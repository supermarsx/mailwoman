#!/usr/bin/env python3
"""Reproduce the self-hosted, pinned Mozilla PDF.js generic viewer (stdlib only).

Install the frozen apps/web dependencies before regenerating.
Run from any directory: python apps/web/scripts/vendor-pdf-viewer.py [--check].
The archive is authenticated by its pinned SHA-256 before any file is extracted.
Our bootstrap and theme are separate files. The deployed modules omit
source-map directives because the archive's maps are not shipped.
"""
import hashlib
import io
import json
from pathlib import Path
import re
import sys
import urllib.request
import zipfile

VERSION = "6.5.438"
SHA256 = "fcbe9ba21d9911843e3502adc178a7f549a524a4055f887bedc942e5490c6ba1"
WORKER_SHA256 = "1e64c8240e54735ec5913b37acd5134747799cb8c6bb3777c70adbc01232d2aa"
URL = f"https://github.com/mozilla/pdf.js/releases/download/v{VERSION}/pdfjs-{VERSION}-dist.zip"
ROOT = Path(__file__).resolve().parents[1] / "public" / "pdfjs"
MANIFEST = ROOT / "manifest.json"
VIEWER_MODULES = {"build/pdf.mjs", "web/viewer.mjs"}
SOURCE_MAP = re.compile(rb"(?m)^//# sourceMappingURL=[^\r\n]+(?:\r?\n)?\Z")
FRAME_CSP = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self' data:; style-src 'self' 'unsafe-inline'; img-src 'self' blob: data:; font-src 'self' blob: data:; connect-src 'self' blob: data:; media-src blob:; frame-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; require-trusted-types-for 'script'; trusted-types default"


def frame_document():
    html = (ROOT / "web/viewer.html").read_text()
    html = re.sub(r'(http-equiv="Content-Security-Policy"\s+content=")[^"]+', lambda match: match[1] + FRAME_CSP, html)
    # Stylesheets first, then the module script: a script ahead of a pending stylesheet makes Firefox log
    # "Layout was forced before the page was fully loaded" for the layout reads the viewer makes on start.
    html = html.replace('<script src="../build/pdf.mjs" type="module"></script>', '')
    html = html.replace('<link rel="stylesheet" href="viewer.css" />', '<link rel="stylesheet" href="viewer.css" />\n<link rel="stylesheet" href="../mailwoman.css" />\n<script src="../bootstrap.mjs" type="module"></script>')
    return html.replace('<script src="viewer.mjs" type="module"></script>', '')


def digest(data):
    return hashlib.sha256(data).hexdigest()


def selected(name):
    if name in ("LICENSE", "build/pdf.mjs", "web/viewer.html", "web/viewer.mjs", "web/viewer.css"):
        return True
    return name.startswith(("web/images/", "web/cmaps/", "web/standard_fonts/", "web/iccs/", "web/locale/", "web/wasm/")) and not name.endswith("/") and "quickjs" not in name.lower()


def main():
    if "--check" in sys.argv:
        manifest = json.loads(MANIFEST.read_text())
        assert manifest["version"] == VERSION and manifest["archiveSha256"] == SHA256
        assert digest((ROOT.parent / "pdf.worker.mjs").read_bytes()) == WORKER_SHA256, "Self-hosted PDF worker must match the pinned viewer version"
        for name, expected in manifest["files"].items():
            data = (ROOT / name).read_bytes()
            assert digest(data) == expected, f"PDF.js asset changed: {name}"
            if name in VIEWER_MODULES:
                assert SOURCE_MAP.search(data) is None, f"Unshipped PDF.js source map: {name}"
        assert (ROOT / "web/mailwoman.html").read_text() == frame_document(), "PDF viewer entry must match reproducible transformation"
        print(f"PDF.js {VERSION}: {len(manifest['files'])} pinned upstream assets verified")
        return
    # A local archive is convenient for offline rebuilds; it is verified identically.
    archive = Path(sys.argv[1]).read_bytes() if len(sys.argv) > 1 else urllib.request.urlopen(URL).read()
    assert digest(archive) == SHA256, "PDF.js archive checksum mismatch"
    files = {}
    with zipfile.ZipFile(io.BytesIO(archive)) as source:
        # The generic distribution ships an unminified worker. Use Mozilla's
        # corresponding minified build to keep the offline cache bounded.
        package = ROOT.parents[1] / "node_modules" / "pdfjs-dist"
        assert json.loads((package / "package.json").read_text())["version"] == VERSION
        worker = (package / "build/pdf.worker.min.mjs").read_bytes()
        assert digest(worker) == WORKER_SHA256
        (ROOT.parent / "pdf.worker.mjs").write_bytes(worker)
        for name in source.namelist():
            if not selected(name):
                continue
            assert ".." not in Path(name).parts and not name.startswith("/")
            data = source.read(name)
            if name in VIEWER_MODULES:
                data = SOURCE_MAP.sub(b"", data)
            target = ROOT / name
            target.parent.mkdir(parents=True, exist_ok=True)
            target.write_bytes(data)
            files[name] = digest(data)
    MANIFEST.write_text(json.dumps({"version": VERSION, "source": URL, "archiveSha256": SHA256, "license": "Apache-2.0 (additional font/CMap/codec notices retained)", "files": files}, indent=2) + "\n")
    (ROOT / "web/mailwoman.html").write_text(frame_document())
    print(f"Vendored {len(files)} PDF.js {VERSION} assets; no maps, sample PDF, PDF scripting or AI runtime")


if __name__ == "__main__":
    main()
