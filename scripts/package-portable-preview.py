"""Assemble unsigned portable previews and launch the staged server on loopback."""
import hashlib
from html.parser import HTMLParser
import os
import secrets
import ssl
import json
from pathlib import Path
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import tomllib
import urllib.request
from urllib.parse import urlsplit

target = sys.argv[1]
windows = sys.platform == "win32"
exe = ".exe" if windows else ""
version = tomllib.loads(Path("Cargo.toml").read_text(encoding="utf-8"))["workspace"]["package"]["version"]
binary_dir = Path("target") / target / "release"
docs = Path("docs/deploy/portable-preview.md")
out = Path("portable").resolve()


def archive(kind, files, web=False):
    name = f"mailwoman-{kind}-{version}-preview-{target}"
    with tempfile.TemporaryDirectory() as work:
        root = Path(work) / name
        root.mkdir()
        for file in files:
            shutil.copy2(binary_dir / (file + exe), root)
        shutil.copy2(docs, root / "README.md")
        shutil.copy2("license.md", root)
        if web:
            shutil.copytree(
                "apps/web/dist", root / "web",
                ignore=shutil.ignore_patterns("*.map", "*.map.br", "*.map.gz"),
            )
            check_web_assets(root / "web")
            smoke(root)
        else:
            subprocess.run([root / ("mailwoman-admin" + exe), "--help"], check=True, timeout=30)
        dest = out / kind
        dest.mkdir(parents=True, exist_ok=True)
        path = Path(shutil.make_archive(str(dest / name), "zip" if windows else "gztar", work, name))
        with path.open("rb") as file:
            digest = hashlib.file_digest(file, "sha256").hexdigest()
        path.with_name(path.name + ".sha256").write_text(f"{digest}  {path.name}\n", encoding="ascii")


class ModuleEntrypoints(HTMLParser):
    def __init__(self):
        super().__init__()
        self.html = False
        self.modules = []

    def handle_starttag(self, tag, attrs):
        self.html |= tag == "html"
        attributes = dict(attrs)
        if tag == "script" and attributes.get("type") == "module" and attributes.get("src"):
            self.modules.append(attributes["src"])


def check_web_assets(web):
    # Check the shipped frontend offline: the anonymous HTML route is intentionally
    # unavailable to automated clients under the server's default policy.
    entrypoints = ModuleEntrypoints()
    entrypoints.feed((web / "index.html").read_text(encoding="utf-8"))
    entrypoints.close()
    if not entrypoints.html or not entrypoints.modules:
        raise RuntimeError("portable web frontend has no HTML/module entry point")
    if not (web / "sw.js").stat().st_size:
        raise RuntimeError("portable web frontend has an empty service worker")
    for src in entrypoints.modules:
        url = urlsplit(src)
        module = (web / url.path.lstrip("/")).resolve()
        if (url.scheme or url.netloc or not module.is_relative_to(web.resolve())
                or not module.is_file() or not module.stat().st_size):
            raise RuntimeError(f"portable web frontend is missing a local module: {src}")


def smoke(root):
    server = root / ("mailwoman" + exe)
    subprocess.run([server, "--version"], check=True, timeout=30)
    subprocess.run([server, "admin", "--help"], check=True, timeout=30)
    # Reserve a port briefly, then bind only on the runner’s loopback interface.
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        port = sock.getsockname()[1]
    with tempfile.TemporaryDirectory() as work:
        password = secrets.token_urlsafe(27) + "!9a"
        env = os.environ | {
            "MW_RENDER_JAIL": "strict",
            "MW_ADMIN_PATH": "/portable-ops",
            "MW_ADMIN_ENABLED": "1",
            "MW_ADMIN_USER": "portable-test",
            "MW_ADMIN_PASSWORD": password,
        }
        ca, cert, key = tls_fixture(Path(work))
        trust = ssl.create_default_context(cafile=str(ca))
        log = Path(work) / "server.log"
        with log.open("wb") as stream:
            proc = subprocess.Popen(
                [server, "serve", "--bind", f"127.0.0.1:{port}", "--db-path",
                 str(Path(work) / "mw.db"), "--web-dir", str(root / "web"),
                 "--tls-cert", str(cert), "--tls-key", str(key),
                 "--http3", "false", "--cookie-secure"],
                cwd=work, env=env, stdout=stream, stderr=subprocess.STDOUT,
            )
            try:
                base = f"https://127.0.0.1:{port}"
                for _ in range(90):
                    if proc.poll() is not None:
                        raise RuntimeError(f"server exited with {proc.returncode}")
                    try:
                        with urllib.request.urlopen(base + "/healthz", timeout=2, context=trust) as res:
                            if res.status == 200:
                                break
                    except OSError:
                        pass
                    time.sleep(1)
                else:
                    raise RuntimeError("portable server did not become healthy")
                cmd = [
                    root / ("mailwoman-admin" + exe), "--admin-url", base + "/portable-ops",
                    "--username", "portable-test", "--ca-certificate", ca,
                    "--credentials-stdin", "whoami",
                ]
                logged_in = subprocess.run(
                    cmd, input=password + "\n", capture_output=True, text=True, timeout=30,
                )
                if logged_in.returncode or logged_in.stderr:
                    raise RuntimeError(f"remote admin login failed: {logged_in.stderr}")
                if json.loads(logged_in.stdout).get("username") != "portable-test":
                    raise RuntimeError("remote admin identity did not match test account")
                refused = subprocess.run(
                    cmd, input="incorrect\n", capture_output=True, text=True, timeout=30,
                )
                if refused.returncode == 0 or "HTTP 401" not in refused.stderr:
                    raise RuntimeError("remote admin accepted incorrect credentials or returned an unexpected response")
            except Exception:
                print(log.read_text(encoding="utf-8", errors="replace"), file=sys.stderr)
                raise
            finally:
                proc.terminate()
                try:
                    proc.wait(timeout=10)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    proc.wait()


def tls_fixture(work):
    openssl = shutil.which("openssl")
    if openssl is None and windows:
        openssl = str(Path(os.environ["ProgramFiles"]) / "Git" / "usr" / "bin" / "openssl.exe")
    if not openssl:
        raise RuntimeError("OpenSSL is required to generate temporary smoke-test certificates")
    ca = work / "ca.pem"
    cert = work / "server.pem"
    key = work / "server-key.pem"
    extensions = work / "extensions.cnf"
    extensions.write_text(
        "subjectAltName=IP:127.0.0.1\nextendedKeyUsage=serverAuth\n",
        encoding="ascii",
    )

    def run(*args):
        subprocess.run([openssl, *args], cwd=work, check=True, capture_output=True, timeout=30)

    run("req", "-x509", "-newkey", "rsa:2048", "-nodes", "-days", "1",
        "-subj", "/CN=Mailwoman Preview Test Root", "-addext", "basicConstraints=critical,CA:TRUE",
        "-keyout", "ca-key.pem", "-out", ca.name)
    run("req", "-newkey", "rsa:2048", "-nodes", "-subj", "/CN=127.0.0.1",
        "-keyout", key.name, "-out", "server.csr")
    run("x509", "-req", "-in", "server.csr", "-CA", ca.name, "-CAkey", "ca-key.pem",
        "-CAcreateserial", "-out", cert.name, "-days", "1", "-extfile", extensions.name)
    return ca, cert, key


archive("server", ["mailwoman", "mw-render", "mailwoman-admin"], web=True)
archive("admin", ["mailwoman-admin"])
