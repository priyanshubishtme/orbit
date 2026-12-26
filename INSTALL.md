# Install Orbit on Windows

Orbit is an unsigned source kit for 64-bit Windows. It runs inside Windows and keeps the checkout folder. The first installation needs internet access and developer tools. The Windows kit includes a prebuilt `cache/desktop/Orbit.exe`, but it is not standalone: run setup before opening it. The source-only GitHub ZIP has no executable; setup builds one.

## Experimental online installer

### Signed MSIX test bundle

The [signed test bundle](https://github.com/priyanshubishtme/orbit/releases/tag/orbit-msix-test-894ec12) is an x64 MSIX containing Orbit Setup. Its SHA-256 is `9f54df7720f705c7d578c3712190eaff3414f3e1ec1639036cdda1c41ee234d0`. The bundle signature verifies and Windows registered `Orbit.Setup` version `1.0.0.0` on the development PC. The certificate subject is `CN=85434AF5-74BD-4E8F-90F0-13F9EA1270DE`, a self-signed test identity. Another PC must explicitly trust the release's public `.cer` certificate before it can install the bundle. Keep the private signing key private. Opening the installed Setup app and completing a clean PC installation have not been verified. This MSIX installs the Setup app, which then downloads and installs Orbit into the user's local Programs folder.

For a Windows signing tool that asks for an MSIX or MSIXBundle, build an unsigned `Orbit-Setup.msixbundle` with `npm run package:msix`. The bundle contains the same online `OrbitSetup.exe`, with a Windows desktop app identity and Orbit logo. The default publisher is `CN=Priyanshu Bisht`; it must match the subject of the certificate used for signing. To set a different identity, run `powershell -NoProfile -ExecutionPolicy Bypass -File native/package-msix.ps1 -Publisher 'CN=Your Certificate Subject'`. The build uses Microsoft.Windows.SDK.BuildTools 10.0.28000.3231 extracted under ignored `cache/sdk-buildtools`, and writes the bundle under ignored `cache/`. Signing and an actual MSIX install remain separate checks. The package launches the online setup app, so internet access and the setup requirements below still apply.

If a signing tool reports `SignerSign() failed (0x8007000B)`, check **Event Viewer → Applications and Services Logs → Microsoft → Windows → AppxPackagingOM → Operational**. Event 150 identifies a mismatch between the package publisher and certificate subject. Rebuild with `-Publisher` set to the certificate's exact subject before signing. A self-signed test certificate may sign successfully yet still be untrusted for installation or public distribution. Use a trusted publisher certificate for the public release.

Download `OrbitSetup-experimental.exe` from the [experimental release](https://github.com/priyanshubishtme/orbit/releases/tag/orbit-setup-beta-894ec12). It is an unsigned, early Windows x64 installer. It bundles Node.js, Python and 7-Zip, and downloads QEMU, Linux packages, JavaScript dependencies and WebView2 if needed. Internet is required. It installs per user to `%LOCALAPPDATA%\Programs\Orbit`; it does not replace Windows. The optional Nora model downloads separately. The installer has been tested in isolated folders on the developer's PC, not on a clean Windows installation; expect Windows to show an unsigned-app warning.

Before running it, save work, close Orbit and stop its existing local server. The installer refuses to proceed if Orbit or port 4180 is in use, or if its target exists without an Orbit installation marker. On update it copies the existing installation into a staging directory, builds there, then retains the previous copy in an `Orbit-backup-*` folder next to the installation. Allow enough free space for a full extra copy, including virtual drives and downloaded models. Those backups contain your private data; keep them private and manage them yourself. If the computer loses power during the final folder swap, restore the retained backup before retrying. Existing shortcuts to another checkout are left alone.

Developers can build the experimental executable with `npm run installer:experimental` from a clean, committed checkout. It produces ignored files in `cache/`. `npm run verify:one-click` tests a fresh online install and update in an isolated folder without shortcuts; it downloads hundreds of megabytes and can retain multiple large folders in `cache/`.

## Before installing

1. Allow at least 5 GB of free space for setup, plus room for virtual drives and model downloads. An 8 GB host is a starting recommendation. A 16 GB host gives more room for browser tabs, a larger Linux guest and AI. These are recommendations, not measured minimums.
2. Install Node.js 24 or newer with npm, Python 3.11 or newer on PATH, and either 7-Zip or QEMU. Windows also needs tar and the .NET Framework 4.x compiler. Setup checks for Microsoft WebView2 Evergreen and, if it is missing, downloads Microsoft's bootstrapper, validates its signature and runs it. Internet access is required for that path. See the [download page](https://priyanshubishtme.github.io/orbit/requirements.html) for links.
3. Download the source ZIP from the [setup page](https://priyanshubishtme.github.io/orbit/#install), extract the whole folder to a permanent writable location, and open it.
4. Run `Check Orbit.cmd` to check the tools and available resources. Then run `Install Orbit.cmd`. It checks the tools, builds the Linux images and desktop, and creates shortcuts. The first build can take time. Keep the folder because the shortcuts point to it.
5. Open Orbit from Start. Select Tour, wait for Linux online, then open Terminal and run `uname -m`. The local server reports `x86_64`.

## Resource choices

Open Settings and choose System. The local Linux server supports 512, 1024, 1536, 2048 and 4096 MiB. Select 512 MiB for shell and Python, and at least 1024 MiB for graphical Linux apps. Browser mode has a separate 192–512 MiB range. Windows, web pages and AI need additional memory. Reduce effects in Settings or Orbit overview when the computer feels slow.

Nora's small local model requires a 491 MB download. The optional larger model requires about 1.12 GB and more working memory. Open Nora and install the desired model there. External AI providers are optional and receive a question only after confirmation. Provider fees and browser access restrictions can apply.

## Android companion

Install Android Studio and add the Android Emulator and SDK Platform-Tools through SDK Manager. In Device Manager create a virtual phone and install a suitable system image. A Play Store image is required for Google Play. In Orbit open Store, select Android, start a virtual phone and refresh once it boots. The Android Emulator opens in a separate window. Its apps and files remain in the Android virtual device. Android setup and a real APK installation were not verified on the developer's current PC because the SDK was absent. Android, Linux and Windows use separate resources and storage.

## Updates, backups and recovery

Save work in every app. Use Settings to export the workspace and keep that backup private. Export recordings from Player separately. Back up an optional Linux drive and Android virtual device separately. Save open website data with its own provider.

Close Orbit and stop its existing local server before updating the same folder. Back up first, update the files, then run `Install Orbit.cmd` again. See [RUNBOOK.md](RUNBOOK.md) for startup and drive backup details. If Linux stops, open Terminal and use Retry Linux. If graphical apps fail, select Server with at least 1024 MiB and reboot. Enable guest networking only when required for packages. Package selections need internet to reinstall on a fresh guest.

Developers can build `npm run desktop:stage` while an earlier desktop is open. It creates `cache/desktop/Orbit-update.exe` without replacing the running executable. Save work and close the open Orbit window before launching that staged build. Existing shortcuts still point to `Orbit.exe`. Run the standard installer after closing Orbit when ready to update those shortcuts and the standard executable.

The preview at the [download page](https://priyanshubishtme.github.io/orbit/#preview) demonstrates the interface without starting Linux or Nora. For remaining limitations and verification, read [TODO.md](TODO.md) and [REPORT.md](REPORT.md).
