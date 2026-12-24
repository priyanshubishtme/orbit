param([switch]$TestBuild)
$ErrorActionPreference = 'Stop'
$root = Split-Path $PSScriptRoot
Set-Location $root
$version = '1.0.4370.26'
$hash = '1C0DACAC84B70109B3FD42F90C53A0BA942ABC3A87590D7A4E0CCD86E4A06CF4'
$out = Join-Path $root 'cache\desktop'
$cache = Join-Path $root 'cache\websdk'
New-Item -ItemType Directory -Force $out,$cache | Out-Null
$zip = Join-Path $cache "$version.zip"
if (!(Test-Path $zip)) {
    Invoke-WebRequest -UseBasicParsing "https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/$version/microsoft.web.webview2.$version.nupkg" -OutFile $zip
}
if ((Get-FileHash $zip -Algorithm SHA256).Hash -ne $hash) { throw 'Unexpected WebView2 SDK checksum.' }
$src = Join-Path $cache $version
if (!(Test-Path "$src\NOTICE.txt")) { Expand-Archive $zip -DestinationPath $src -Force }
Copy-Item "$src\lib\net462\Microsoft.Web.WebView2.Core.dll","$src\lib\net462\Microsoft.Web.WebView2.WinForms.dll","$src\runtimes\win-x64\native\WebView2Loader.dll","$src\NOTICE.txt","$src\LICENSE.txt" $out -Force
node native/icon.mjs
if ($LASTEXITCODE) { throw 'Icon build failed' }
$compiler = "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe"
$flags = if ($TestBuild) { '/define:TEST' } else { '/define:RELEASE' }
$name = if ($TestBuild) { 'OrbitTest' } else { 'Orbit' }
& $compiler $flags /nologo /target:winexe /platform:x64 /optimize+ /utf8output /codepage:65001 "/out:$out\$name.exe" "/win32icon:$out\Orbit.ico" "/win32manifest:native\app.manifest" /r:System.Web.Extensions.dll /r:System.Net.Http.dll "/r:$out\Microsoft.Web.WebView2.Core.dll" "/r:$out\Microsoft.Web.WebView2.WinForms.dll" native\Orbit.cs native\Tabs.cs
if ($LASTEXITCODE) { throw 'Desktop build failed. Close any running Orbit desktop window before rebuilding.' }
Write-Output "Built $out\$name.exe"
