#!/usr/bin/env bash
# Only for disposable Ubuntu Actions runners building the full server suite.
# Hundreds of integration binaries each link the server. Keep room for
# both the executables and the coverage profiles they write at runtime.
set -euo pipefail
[[ ${GITHUB_ACTIONS:-} == true && ${RUNNER_ENVIRONMENT:-} == github-hosted && ${RUNNER_OS:-} == Linux ]] || {
    echo "Expected a GitHub-hosted Linux runner" >&2
    exit 1
}
df -h /
sudo rm -rf /usr/share/dotnet /usr/local/lib/android /opt/ghc /opt/hostedtoolcache/CodeQL /usr/local/share/boost
swapfile="${RUNNER_TEMP:?}/server-tests.swap"
sudo fallocate -l 8G "$swapfile"
sudo chmod 600 "$swapfile"
sudo mkswap "$swapfile"
sudo swapon "$swapfile"
free -h
df -h /
