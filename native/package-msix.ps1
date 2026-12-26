param(
    [string]$Publisher = 'CN=Priyanshu Bisht',
    [string]$Version = '1.0.0.0'
)
$ErrorActionPreference = 'Stop'
$root = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$sdk = Join-Path $root 'cache/sdk-buildtools/bin/10.0.28000.0/x64/makeappx.exe'
$installer = Join-Path $root 'cache/OrbitSetup-experimental.exe'
$stage = Join-Path $root 'cache/msix-stage'
$packageFolder = Join-Path $root 'cache/msix-package'
$output = Join-Path $root 'cache/Orbit-Setup.msixbundle'
if (-not (Test-Path -LiteralPath $sdk)) { throw 'Download Microsoft.Windows.SDK.BuildTools 10.0.28000.3231 into cache/sdk-buildtools first.' }
if (-not (Test-Path -LiteralPath $installer)) { throw 'Run npm run installer:experimental first.' }
if ($Publisher -notmatch '^CN=[^<>"&]+$') { throw 'Publisher must be a certificate subject such as CN=Your Name.' }
if ($Version -notmatch '^\d+\.\d+\.\d+\.\d+$') { throw 'Version must have four numeric parts.' }
New-Item -ItemType Directory -Force $stage,$packageFolder | Out-Null
foreach ($folder in @($stage,$packageFolder)) {
    $absolute = [IO.Path]::GetFullPath($folder)
    if (-not $absolute.StartsWith((Join-Path $root 'cache') + [IO.Path]::DirectorySeparatorChar, [StringComparison]::OrdinalIgnoreCase)) { throw 'Invalid staging path.' }
    Get-ChildItem -LiteralPath $absolute -File -Force | Remove-Item -Force
}
Copy-Item -LiteralPath $installer -Destination (Join-Path $stage 'OrbitSetup.exe')
& node (Join-Path $root 'native/msix-icons.mjs') $stage
if ($LASTEXITCODE -ne 0) { throw 'Icon rendering failed.' }
$manifest = @'
<?xml version="1.0" encoding="utf-8"?>
<Package xmlns="http://schemas.microsoft.com/appx/manifest/foundation/windows10"
 xmlns:uap="http://schemas.microsoft.com/appx/manifest/uap/windows10"
 xmlns:uap10="http://schemas.microsoft.com/appx/manifest/uap/windows10/10"
 xmlns:rescap="http://schemas.microsoft.com/appx/manifest/foundation/windows10/restrictedcapabilities">
  <Identity Name="Orbit.Setup" Version="VERSION" Publisher="PUBLISHER" ProcessorArchitecture="x64"/>
  <Properties>
    <DisplayName>Orbit setup</DisplayName>
    <PublisherDisplayName>Orbit</PublisherDisplayName>
    <Description>Online setup for the Orbit study desktop</Description>
    <Logo>Orbit150.png</Logo>
  </Properties>
  <Resources><Resource Language="en-us"/></Resources>
  <Dependencies><TargetDeviceFamily Name="Windows.Desktop" MinVersion="10.0.19041.0" MaxVersionTested="10.0.26100.0"/></Dependencies>
  <Capabilities><rescap:Capability Name="runFullTrust"/></Capabilities>
  <Applications>
    <Application Id="OrbitSetup" Executable="OrbitSetup.exe" uap10:RuntimeBehavior="packagedClassicApp" uap10:TrustLevel="mediumIL">
      <uap:VisualElements DisplayName="Orbit setup" Description="Install Orbit" Square150x150Logo="Orbit150.png" Square44x44Logo="Orbit44.png" BackgroundColor="#171A2C"/>
    </Application>
  </Applications>
</Package>
'@
$manifest = $manifest.Replace('VERSION',$Version).Replace('PUBLISHER',$Publisher)
Set-Content -LiteralPath (Join-Path $stage 'AppxManifest.xml') -Value $manifest -Encoding UTF8
$package = Join-Path $packageFolder 'Orbit-Setup-x64.msix'
& $sdk pack /d $stage /p $package /o
if ($LASTEXITCODE -ne 0) { throw 'MakeAppx pack failed.' }
& $sdk bundle /d $packageFolder /p $output /o
if ($LASTEXITCODE -ne 0) { throw 'MakeAppx bundle failed.' }
Write-Host "Created $output"
Write-Host 'The bundle is unsigned. Its publisher must match the certificate used by your signing tool.'
