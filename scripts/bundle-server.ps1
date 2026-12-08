# Bundle the release `mw-server` binary into the desktop shell resources for
# SELF-CONTAINED mode (§4.1 / plan §3 e3). Windows counterpart of
# bundle-server.sh. The engine is spawned as a SIBLING PROCESS, never linked in
# (SPEC §16). `tauri.conf.json` ships `resources/mw-server*`; the shell resolves it
# at runtime (selfcontained.rs `resolve_bundled_server`). Run before `tauri build`.
$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')

# MW_EMBED_SPA=0: the shell shows its own embedded web client and uses this server
# only as an API server over loopback, so the server's copy of apps/web/dist
# would be unused bytes (~67 MB, t141 2026-12-08; crates/mw-web-assets/build.rs).
Write-Host '[bundle-server] building release mw-server (MW_EMBED_SPA=0: no second web client copy)...'
$previousEmbed = $env:MW_EMBED_SPA
$env:MW_EMBED_SPA = '0'
try {
    cargo build --release -p mw-server
} finally {
    $env:MW_EMBED_SPA = $previousEmbed
}
# `$ErrorActionPreference = 'Stop'` does not act on a native command's exit code,
# so a failed build would fall through to a stale binary from an earlier run.
if ($LASTEXITCODE -ne 0) {
    throw "[bundle-server] cargo build failed with exit code $LASTEXITCODE"
}

# The `mw-server` crate's binary is named `mailwoman` ([[bin]] name); rename it to
# the stable resource name `mw-server.exe` the shell resolves at runtime.
$targetDir = if ($env:CARGO_TARGET_DIR) { $env:CARGO_TARGET_DIR } else { 'target' }
$bin = Join-Path $targetDir 'release/mailwoman.exe'
if (-not (Test-Path $bin)) { throw "[bundle-server] $bin not found after build" }

$dest = 'apps/desktop/src-tauri/resources'
New-Item -ItemType Directory -Force -Path $dest | Out-Null
Copy-Item -Force $bin (Join-Path $dest 'mw-server.exe')

$sizeMb = [int]((Get-Item $bin).Length / 1MB)
Write-Host "[bundle-server] copied mailwoman.exe -> $dest/mw-server.exe ($sizeMb MB)"
if ($sizeMb -gt 266) {
    Write-Warning "[bundle-server] bundled mw-server is $sizeMb MB (> 266 MB self-contained budget, §16)"
}
