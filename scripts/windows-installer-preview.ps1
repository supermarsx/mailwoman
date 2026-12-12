# An unsigned, endpoint-less thin-client preview on a disposable native Windows host.
# Authenticode signing and publication remain separate release decisions.
[CmdletBinding()]
param(
    [Parameter(Mandatory)]
    [ValidateSet('x86_64-pc-windows-msvc', 'aarch64-pc-windows-msvc')]
    [string] $Target
)

$ErrorActionPreference = 'Stop'
Set-StrictMode -Version Latest
if (-not $IsWindows -or $env:GITHUB_ACTIONS -ne 'true' -or -not $env:RUNNER_TEMP) {
    throw 'Preview smoke installs and uninstalls an app; run only on a disposable Windows Actions runner.'
}
$nativeArch = [System.Runtime.InteropServices.RuntimeInformation]::OSArchitecture.ToString()
$expectedArch = if ($Target -eq 'aarch64-pc-windows-msvc') { 'Arm64' } else { 'X64' }
$expectedMachine = if ($expectedArch -eq 'Arm64') { 0xAA64 } else { 0x8664 }
if ($nativeArch -ne $expectedArch) { throw "Expected a native $expectedArch runner; got $nativeArch." }
Set-Location (Join-Path $PSScriptRoot '..')

function Assert-Exit([string] $Label) {
    if ($LASTEXITCODE -ne 0) { throw "$Label failed ($LASTEXITCODE)." }
}
function Invoke-Installer([string] $Path) {
    $process = Start-Process -FilePath $Path -ArgumentList '/S' -Wait -PassThru
    if ($process.ExitCode -ne 0) { throw "$Path exited $($process.ExitCode)." }
}
function Get-PeMachine([string] $Path) {
    $reader = [System.IO.BinaryReader]::new([System.IO.File]::OpenRead($Path))
    try {
        if ($reader.ReadUInt16() -ne 0x5A4D) { throw 'Installed file is not MZ.' }
        $reader.BaseStream.Position = 0x3C
        $reader.BaseStream.Position = $reader.ReadUInt32()
        if ($reader.ReadUInt32() -ne 0x00004550) { throw 'Installed file is not PE.' }
        return $reader.ReadUInt16()
    } finally { $reader.Dispose() }
}

function Get-ExpectedNsisPayloadHash([string] $Path) {
    # Tauri CLI 2.11.0 patches the first bundle type marker before NSIS
    # copies the EXE, then restores the original Cargo output.
    $bytes = [IO.File]::ReadAllBytes($Path)
    $original = '__TAURI_BUNDLE_TYPE_VAR_UNK'
    $replacement = [Text.Encoding]::ASCII.GetBytes('__TAURI_BUNDLE_TYPE_VAR_NSS')
    # Latin-1 maps every input byte to exactly one character, preserving offsets.
    $offset = [Text.Encoding]::Latin1.GetString($bytes).IndexOf($original, [StringComparison]::Ordinal)
    if ($offset -lt 0) { throw 'Tauri bundle type marker not found in the compiled application.' }
    [Array]::Copy($replacement, 0, $bytes, $offset, $replacement.Length)
    return [Convert]::ToHexString([Security.Cryptography.SHA256]::HashData($bytes))
}

# No baked endpoint, no updater, no bundled server, and no machine provisioning.
foreach ($name in 'MW_SHELL_SERVER_URL', 'MW_SHELL_UPDATER_URL', 'MW_SHELL_UPDATER_PUBKEY') {
    Remove-Item "Env:$name" -ErrorAction SilentlyContinue
}
$env:MW_SHELL_NO_SERVER_URL = '1'
$env:MW_SELF_CONTAINED = '0'
$configPath = 'apps/desktop/src-tauri/tauri.conf.json'
$windowsConfigPath = 'apps/desktop/src-tauri/tauri.windows.conf.json'
$windowsConfig = Get-Content -LiteralPath $windowsConfigPath -Raw | ConvertFrom-Json -AsHashtable
$config = Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json -AsHashtable
if ($config.identifier -ne 'com.mailwoman.desktop' -or $config.productName -ne 'Mailwoman') {
    throw 'Unexpected desktop package identity.'
}
if ($config.bundle.windows.nsis.installMode -ne 'perMachine') {
    throw 'Smoke currently expects the existing per-machine NSIS package.'
}
if (Test-Path -LiteralPath (Join-Path $env:ProgramData 'Mailwoman/server.json')) {
    throw 'Smoke expects a clean, unprovisioned test VM.'
}
$programFiles = if ($env:ProgramW6432) { $env:ProgramW6432 } else { $env:ProgramFiles }
$installDir = Join-Path $programFiles 'Mailwoman'
if (Test-Path -LiteralPath $installDir) { throw "Refusing to overwrite an existing install: $installDir" }

pnpm -C apps/web install --frozen-lockfile
Assert-Exit 'SPA dependencies'
pnpm -C apps/web build
Assert-Exit 'SPA build'
node scripts/emit-bundle-hash.mjs
Assert-Exit 'SPA integrity hash'

$metadata = cargo metadata --locked --format-version 1 --no-deps | ConvertFrom-Json -AsHashtable
Assert-Exit 'workspace metadata'
$desktop = @($metadata.packages | Where-Object { $_.name -eq 'mailwoman-desktop' })
if ($desktop.Count -ne 1 -or $desktop[0].version -ne $config.version) {
    throw 'Rust and Tauri release versions disagree.'
}
$version = $config.version
$artifactDir = Join-Path $env:RUNNER_TEMP 'mailwoman-windows-preview'
New-Item $artifactDir -ItemType Directory | Out-Null
# The tracked text placeholder satisfies Cargo's resource glob; it is not an engine.
$stagedEngines = @(Get-ChildItem 'apps/desktop/src-tauri/resources' -Filter 'mw-server*' -File -ErrorAction SilentlyContinue |
    Where-Object Name -ne 'mw-server.placeholder')
if ($stagedEngines.Count -gt 0) {
    throw 'Thin preview checkout must not contain a bundled server.'
}

# Temporary build config in this throwaway checkout only. Keep the committed
# production signing config unchanged and never call a publishing action here.
$originalConfig = [IO.File]::ReadAllBytes((Resolve-Path $configPath).Path)
$originalWindowsConfig = [IO.File]::ReadAllBytes((Resolve-Path $windowsConfigPath).Path)
try {
    $config.bundle.targets = @('nsis')
    $config.bundle.resources = @()
    # Tauri merges the Windows resource map after the common configuration.
    # Preserve the policy files and shell integration in the platform overlay.
    if ($windowsConfig.bundle.resources -isnot [System.Collections.IDictionary]) {
        throw 'Unexpected Windows Tauri resource configuration.'
    }
    $windowsConfig.bundle.resources.Remove('resources/mw-server*')
    $config.bundle.createUpdaterArtifacts = $false
    $config.bundle.windows.Remove('certificateThumbprint')
    $config.bundle.windows.Remove('timestampUrl')
    $config | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $configPath -Encoding utf8
    $windowsConfig | ConvertTo-Json -Depth 100 | Set-Content -LiteralPath $windowsConfigPath -Encoding utf8
    Push-Location apps/desktop
    try {
        # The existing desktop package has no committed pnpm lockfile.
        # Invoke its CLI at an exact version rather than a floating range.
        pnpm dlx @tauri-apps/cli@2.11.0 build --ci --target $Target --bundles nsis -- --locked
        Assert-Exit 'NSIS preview bundle'
    } finally { Pop-Location }
} finally {
    try {
        [IO.File]::WriteAllBytes((Resolve-Path $windowsConfigPath).Path, $originalWindowsConfig)
    } finally {
        [IO.File]::WriteAllBytes((Resolve-Path $configPath).Path, $originalConfig)
    }
}

$bundleDir = Join-Path $metadata.target_directory "$Target/release/bundle/nsis"
$installer = @(Get-ChildItem -LiteralPath $bundleDir -Filter '*-setup.exe' -File)
if ($installer.Count -ne 1) { throw 'Expected exactly one fresh NSIS setup bundle.' }
$exe = Join-Path $installDir 'mailwoman-desktop.exe'
$uninstaller = Join-Path $installDir 'uninstall.exe'
$preview = $null
try {
    Invoke-Installer $installer[0].FullName
    if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw "App not installed: $exe" }
    if ((Get-PeMachine $exe) -ne $expectedMachine) { throw "Installed PE does not match $Target." }
    $builtExe = Join-Path $metadata.target_directory "$Target/release/mailwoman-desktop.exe"
    if ((Get-FileHash -LiteralPath $exe).Hash -ne (Get-ExpectedNsisPayloadHash $builtExe)) {
        throw 'Installed executable does not match the compiled NSIS payload.'
    }
    $installedServerFiles = @(Get-ChildItem -LiteralPath $installDir -Filter 'mw-server*' -Recurse -File)
    if ($installedServerFiles.Count -gt 0) {
        throw "The thin installer packaged server resources: $($installedServerFiles.FullName -join ', ')"
    }

    $preview = Start-Process -FilePath $exe -PassThru
    $deadline = (Get-Date).AddSeconds(30)
    do {
        Start-Sleep -Milliseconds 500
        $preview.Refresh()
        if ($preview.HasExited) { throw "Desktop app exited at startup ($($preview.ExitCode))." }
        if ($preview.MainWindowHandle -ne [IntPtr]::Zero -and $preview.MainWindowTitle -eq 'Mailwoman') {
            break
        }
    } while ((Get-Date) -lt $deadline)
    if ($preview.MainWindowHandle -eq [IntPtr]::Zero -or $preview.MainWindowTitle -ne 'Mailwoman') {
        throw 'The integrity-checked Mailwoman window did not appear in the Windows session.'
    }
    Write-Host "Native $Target desktop window appeared on a clean, unprovisioned VM."
} finally {
    if ($null -ne $preview -and -not $preview.HasExited) {
        if (-not ($preview.CloseMainWindow() -and $preview.WaitForExit(5000))) {
            Stop-Process -Id $preview.Id -Force -ErrorAction SilentlyContinue
            $preview.WaitForExit(5000) | Out-Null
        }
    }
    if (Test-Path -LiteralPath $uninstaller -PathType Leaf) { Invoke-Installer $uninstaller }
    if (Test-Path -LiteralPath $exe) { throw 'NSIS uninstall did not remove the desktop executable.' }
}

$arch = if ($expectedArch -eq 'Arm64') { 'arm64' } else { 'x64' }
$name = "Mailwoman_$($version)_$arch-unsigned-preview-setup.exe"
$output = Join-Path $artifactDir $name
Copy-Item -LiteralPath $installer[0].FullName -Destination $output
$hash = (Get-FileHash -LiteralPath $output -Algorithm SHA256).Hash.ToLowerInvariant()
"${hash}  $name" | Set-Content (Join-Path $artifactDir 'SHA256SUMS') -Encoding ascii
