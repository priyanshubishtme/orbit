# Install Orbit on Windows

## Windows downloads

Open the [Windows setup page](https://priyanshubishtme.github.io/orbit/setup.html) and choose **Download Orbit for Windows**. Open `OrbitSetup.exe`, review the data estimate and consent to the downloads. The progress bar shows the current stage, elapsed time and an estimated time remaining. Expand **Show details** for the setup log.

The online installer includes Node, Python and 7-Zip and downloads Linux, QEMU, app dependencies and WebView2 when needed. Allow roughly 1–2 GB of network data and at least 5 GB of free disk space. Actual usage varies. Close Orbit before updating. The installer retains the previous installation as a backup, which can contain personal data.

The separate desktop MSIX bundle contains the app and Linux runtime. It is unsigned and uses a development identity. It requires the publisher's matching identity and appropriate signing before installation or Store submission. The earlier signed Orbit Setup test bundle contains the setup program, not the desktop app. See [Windows packaging](WINDOWS-PACKAGING.md).

## Source installation

The instructions below apply to building from the source kit. The online EXE supplies its own private Node, Python and 7-Zip runtimes.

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
