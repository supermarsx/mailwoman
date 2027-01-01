"""Run the workspace test gate within the macOS runner's disk budget."""

import json
import os
from pathlib import Path
import shutil
import subprocess
import sys


EXCLUDED = ("mailwoman-desktop", "mailwoman-mobile")


def plan(metadata):
    features = {node["id"]: set(node["features"]) for node in metadata["resolve"]["nodes"]}
    members = set(metadata["workspace_members"])
    units, integrations = set(), {}
    for package in metadata["packages"]:
        pid = package["id"]
        if pid not in members or package["name"] in EXCLUDED:
            continue
        for target in package["targets"]:
            if not target["test"]:
                continue
            name, kind = target["name"], tuple(target["kind"])
            # Match Cargo's --tests handling. Explicit --test <name> would
            # otherwise require enabling opt-in features on the workspace.
            if not set(target.get("required-features", ())) <= features[pid]:
                print(f"Disabled by required-features: {package['name']}/{name}")
                continue
            key = (pid, kind, name)
            if kind == ("test",):
                # The same name can occur in multiple packages. --workspace
                # selects all of them, so request the name just once.
                integrations.setdefault(name, set()).add(key)
            elif set(kind) & {"lib", "rlib", "bin", "proc-macro"}:
                units.add(key)
            else:
                raise RuntimeError(f"Uncovered test target: {key}")
    yield ["--lib", "--bins"], units
    names = sorted(integrations)
    for start in range(0, len(names), 16):
        batch = names[start:start + 16]
        yield ([arg for name in batch for arg in ("--test", name)],
               set().union(*(integrations[name] for name in batch)))


def run_batch(args, expected, deps):
    command = ["cargo", "test", "--locked", "--workspace"]
    for package in EXCLUDED:
        command.extend(["--exclude", package])
    command.extend([*args, "--message-format=json-render-diagnostics", "--", "--test-threads=1"])
    free = shutil.disk_usage(".").free / (1024 ** 3)
    print(f"Running {len(expected)} test executables ({free:.1f} GiB free): {' '.join(args)}", flush=True)
    binaries = {}
    building = True
    with subprocess.Popen(command, stdout=subprocess.PIPE, text=True, errors="replace") as process:
        for line in process.stdout:
            # Never treat test output as an artifact path.
            if not building:
                print(line, end="")
                continue
            message = json.loads(line)
            if message["reason"] == "build-finished":
                building = False
            elif (message["reason"] == "compiler-artifact" and message["profile"]["test"]
                  and message["executable"]):
                target = message["target"]
                key = (message["package_id"], tuple(target["kind"]), target["name"])
                binaries[key] = Path(message["executable"])
        if process.wait():
            raise subprocess.CalledProcessError(process.returncode, command)
    if building or binaries.keys() != expected:
        raise RuntimeError(f"Unexpected test target set: {expected ^ binaries.keys()}")
    # Keep every dependency, build output and fixture. Release only this
    # successful batch's test executables, never a directory or a glob.
    for binary in binaries.values():
        if binary.is_symlink() or binary.resolve().parent != deps or not binary.is_file():
            raise RuntimeError(f"Unexpected test executable path: {binary}")
        binary.unlink()


def main():
    metadata = json.loads(subprocess.check_output(
        ["cargo", "metadata", "--locked", "--format-version=1"]
    ))
    batches = list(plan(metadata))
    print(f"{sum(len(targets) for _, targets in batches)} test executables in {len(batches)} batches")
    if sys.argv[1:] == ["--list"]:
        return
    if sys.argv[1:] or os.environ.get("RUNNER_ENVIRONMENT") != "github-hosted":
        raise SystemExit("Use --list outside a GitHub-hosted runner")
    deps = (Path(metadata["target_directory"]) / "debug" / "deps").resolve()
    for args, expected in batches:
        run_batch(args, expected, deps)


if __name__ == "__main__":
    main()
