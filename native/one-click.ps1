param(
    [Parameter(Mandatory=$true)][string]$Target,
    [Parameter(Mandatory=$true)][string]$SourceArchive,
    [Parameter(Mandatory=$true)][string]$NodeArchive,
    [Parameter(Mandatory=$true)][string]$PythonArchive,
    [Parameter(Mandatory=$true)][string]$SevenArchive,
    [Parameter(Mandatory=$true)][string]$SevenSourceArchive,
    [Parameter(Mandatory=$true)][string]$SourceSha256,
    [switch]$NoShortcuts,
    [switch]$AllowActiveServerForTest,
    [string]$TestSeed
)
$ErrorActionPreference = 'Stop'

function Verify-Archive([string]$path, [string]$expected) {
    if (-not (Test-Path -LiteralPath $path -PathType Leaf)) { throw "Missing installer payload: $path" }
    $stream = [IO.File]::OpenRead($path)
    $sha = [Security.Cryptography.SHA256]::Create()
    try { $actual = [BitConverter]::ToString($sha.ComputeHash($stream)).Replace('-', '') }
    finally { $sha.Dispose(); $stream.Dispose() }
    if ($actual -ne $expected) { throw "Installer payload checksum mismatch: $path" }
}
function Check-DesktopClosed {
    $mutex = $null
    try {
        $mutex = [Threading.Mutex]::OpenExisting('Local\OrbitDesktop')
        throw 'Close Orbit and save your work before installing or updating.'
    } catch [System.Threading.WaitHandleCannotBeOpenedException] {
        # No desktop is running.
    } finally { if ($mutex) { $mutex.Dispose() } }
    if (-not $AllowActiveServerForTest) {
        $tcp = New-Object Net.Sockets.TcpClient
        try {
            $attempt = $tcp.BeginConnect('127.0.0.1', 4180, $null, $null)
            if ($attempt.AsyncWaitHandle.WaitOne(500) -and $tcp.Connected) {
                throw 'Port 4180 is in use. Save your work and stop the existing Orbit server before setup.'
            }
        } finally { $tcp.Close() }
    }
}
function Copy-Tree([string]$from, [string]$to) {
    New-Item -ItemType Directory -Path $to -Force | Out-Null
    & robocopy.exe $from $to /E /XJ /R:1 /W:1 /NFL /NDL /NJH /NJS /NP | Out-Null
    if ($LASTEXITCODE -ge 8) { throw "Copy failed ($LASTEXITCODE): $from" }
}
function Expand-WithTar([string]$archive, [string]$destination, [string[]]$extra = @()) {
    New-Item -ItemType Directory -Path $destination -Force | Out-Null
    & (Join-Path $env:WINDIR 'System32/tar.exe') -xf $archive -C $destination @extra
    if ($LASTEXITCODE -ne 0) { throw "Could not extract installer payload: $archive" }
}

if (-not [Environment]::Is64BitOperatingSystem) { throw 'Orbit requires 64-bit Windows.' }
Write-Host 'ORBIT_PROGRESS 2 Verifying setup files'
Verify-Archive $SourceArchive $SourceSha256
Verify-Archive $NodeArchive '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc'
Verify-Archive $PythonArchive '9e35319bffedab8b36ad44d8f377cb4f1733bcec257a0b6d04d94f01486ddb38'
Verify-Archive $SevenArchive '9b697f65ecc2d9b0152f5ee96d72dde522a7827690349d9307935dacf40f42ec'
Verify-Archive $SevenSourceArchive 'e0364d39e8208557d939472c9a12d02ed1c12f45ca402e3b408bcaa63b36dd93'
$Target = [IO.Path]::GetFullPath($Target).TrimEnd('\')
$parent = [IO.Path]::GetDirectoryName($Target)
if (-not $parent -or $Target -eq [IO.Path]::GetPathRoot($Target)) { throw 'Choose a valid installation directory.' }
$marker = Join-Path $Target '.orbit-managed-install'
if ((Test-Path -LiteralPath $Target) -and ((-not (Test-Path -LiteralPath $marker -PathType Leaf)) -or ((Get-Content -LiteralPath $marker -Raw).Trim() -ne 'Orbit managed installation v1'))) {
    throw 'The installation folder already exists and is not an Orbit managed installation. No files were changed.'
}
if ((Test-Path -LiteralPath $Target) -and ((Get-Item -LiteralPath $Target -Force).Attributes -band [IO.FileAttributes]::ReparsePoint)) { throw 'The installation folder must not be a symbolic link or junction.' }
if ($TestSeed -and (Test-Path -LiteralPath $Target)) { throw 'A test seed is only allowed for a new installation.' }
Check-DesktopClosed
New-Item -ItemType Directory -Path $parent -Force | Out-Null
$stage = Join-Path $parent ('.orbit-stage-' + [Guid]::NewGuid().ToString('N'))
$backup = Join-Path $parent ('Orbit-backup-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $stage | Out-Null
$oldPath = $env:PATH
$oldQemu = $env:QEMU
try {
    Write-Host 'ORBIT_PROGRESS 4 Preparing a separate installation folder'
    if (Test-Path -LiteralPath $Target) { Write-Host 'Copying the current installation and data into a staging folder...'; Copy-Tree $Target $stage }
    $source = Join-Path $stage ('.orbit-source-' + [Guid]::NewGuid().ToString('N'))
    Expand-WithTar $SourceArchive $source
    Copy-Tree (Join-Path $source 'orbit') $stage
    if (-not ([IO.Path]::GetFullPath($source).StartsWith($stage + '\', [StringComparison]::OrdinalIgnoreCase))) { throw 'Invalid temporary source path.' }
    Remove-Item -LiteralPath $source -Recurse -Force
    $node = Join-Path $stage 'runtime/node-v24.24.0'
    $python = Join-Path $stage 'runtime/python-3.13.17'
    $seven = Join-Path $stage 'runtime/7zip-26.06'
    Write-Host 'ORBIT_PROGRESS 6 Extracting Node, Python and 7-Zip'
    Expand-WithTar $NodeArchive $node @('--strip-components=1')
    Expand-WithTar $PythonArchive $python
    Expand-WithTar $SevenArchive $seven @('7z.exe', '7z.dll', 'License.txt')
    Copy-Item -LiteralPath $SevenSourceArchive -Destination (Join-Path $seven '7z2606-src.7z') -Force
    # The desktop host prefers this private Node. npm and Python remain beside it.
    Copy-Item -LiteralPath (Join-Path $node 'node.exe') -Destination (Join-Path $stage 'runtime/node.exe') -Force
    $env:PATH = "$node;$python;$seven;$(Join-Path $env:WINDIR 'System32');$(Join-Path $env:WINDIR 'System32/WindowsPowerShell/v1.0')"
    $env:QEMU = $null
    if ($TestSeed) {
        foreach ($name in @('node_modules', 'cache')) {
            $path = Join-Path $TestSeed $name
            if (Test-Path -LiteralPath $path -PathType Container) { Copy-Tree $path (Join-Path $stage $name) }
        }
    }
    Push-Location -LiteralPath $stage
    try {
        Write-Host 'Building Orbit and its Linux guests. Downloads may take several minutes...'
        & (Join-Path $node 'node.exe') 'native/setup.mjs' --no-shortcuts
        if ($LASTEXITCODE -ne 0) { throw "Orbit setup failed ($LASTEXITCODE). The previous installation was not changed." }
    } finally { Pop-Location }
    Set-Content -LiteralPath (Join-Path $stage '.orbit-managed-install') -Value 'Orbit managed installation v1'
    Write-Host 'ORBIT_PROGRESS 97 Activating the new version'
    Check-DesktopClosed
    $hadOld = Test-Path -LiteralPath $Target
    if ($hadOld) { [IO.Directory]::Move($Target, $backup) }
    try { [IO.Directory]::Move($stage, $Target) }
    catch {
        if ($hadOld -and -not (Test-Path -LiteralPath $Target)) { [IO.Directory]::Move($backup, $Target) }
        throw
    }
    if ($hadOld) { Write-Host "Previous installation and data retained at $backup" }
    Write-Host 'ORBIT_PROGRESS 99 Finishing setup'
    if (-not $NoShortcuts) {
        $exe = Join-Path $Target 'cache/desktop/Orbit.exe'
        $p = Start-Process -FilePath $exe -ArgumentList '--install-shortcuts' -Wait -PassThru -WindowStyle Hidden
        if ($p.ExitCode -ne 0) { Write-Warning "Orbit installed, but shortcuts could not be created (exit $($p.ExitCode)). Start $exe directly." }
    }
    Write-Host "Orbit installed at $Target"
} finally {
    $env:PATH = $oldPath
    $env:QEMU = $oldQemu
    if (Test-Path -LiteralPath $stage) { Write-Warning "Setup did not finish; staging files remain at $stage for review." }
}
