param([string]$SeedFixture)
# Build the experimental TEST executable first. This creates a unique install
# under cache, never adds shortcuts, and keeps both test installations.
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
Set-Location -LiteralPath $root
$exe = Join-Path $root 'cache/OrbitSetup-test.exe'
if (-not (Test-Path -LiteralPath $exe -PathType Leaf)) { throw 'Run npm run installer:experimental first.' }
$target = Join-Path (Join-Path $root 'cache') ('one-click-fixture-' + [Guid]::NewGuid().ToString('N'))
function Run-Installer([string[]]$testArgs) {
    $p = Start-Process -FilePath $exe -ArgumentList $testArgs -Wait -PassThru -WindowStyle Hidden
    if ($p.ExitCode -ne 0) {
        Get-Content -LiteralPath ($target + '.test.log') -Tail 25 -ErrorAction SilentlyContinue
        throw "Installer exited with $($p.ExitCode)."
    }
}
$first = @('--test', ('"' + $target + '"'))
if ($SeedFixture) { $first += ('"' + [IO.Path]::GetFullPath($SeedFixture) + '"') }
Run-Installer $first
foreach ($folder in @('cache/personal', 'cache/drives', 'Projects')) {
    New-Item -ItemType Directory -Path (Join-Path $target $folder) -Force | Out-Null
    Set-Content -LiteralPath (Join-Path (Join-Path $target $folder) 'fixture.txt') -Value ('keep ' + $folder)
}
Run-Installer @('--test', ('"' + $target + '"'))
foreach ($folder in @('cache/personal', 'cache/drives', 'Projects')) {
    if ((Get-Content -LiteralPath (Join-Path (Join-Path $target $folder) 'fixture.txt') -Raw).Trim() -ne ('keep ' + $folder)) {
        throw "Update altered $folder."
    }
}
if (-not (Test-Path -LiteralPath (Join-Path $target 'runtime/node.exe') -PathType Leaf)) { throw 'Bundled Node is missing.' }
if (-not (Test-Path -LiteralPath (Join-Path $target 'cache/desktop/Orbit.exe') -PathType Leaf)) { throw 'Desktop executable is missing.' }
$unmanaged = Join-Path (Join-Path $root 'cache') ('one-click-unmanaged-' + [Guid]::NewGuid().ToString('N'))
New-Item -ItemType Directory -Path $unmanaged | Out-Null
Set-Content -LiteralPath (Join-Path $unmanaged 'keep.txt') -Value 'keep'
$p = Start-Process -FilePath $exe -ArgumentList @('--test', ('"' + $unmanaged + '"')) -Wait -PassThru -WindowStyle Hidden
if ($p.ExitCode -eq 0 -or (Get-Content -LiteralPath (Join-Path $unmanaged 'keep.txt') -Raw).Trim() -ne 'keep') {
    throw 'The installer failed to protect an unmanaged folder.'
}
Write-Host "Install, update, data preservation and unmanaged-folder checks passed: $target"
Write-Host 'Run native/verify.mjs --gui inside the fixture to test its Linux guest.'
