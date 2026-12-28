# Windows packaging

## Choose a download

The [setup page](https://priyanshubishtme.github.io/orbit/setup.html) links to two different artifacts.

The files are attached to the [Orbit Desktop 1.1.0 release](https://github.com/priyanshubishtme/orbit/releases/tag/orbit-desktop-1.1.0).

- **OrbitSetup.exe** is the per-user online installer. It includes Node, Python and 7-Zip. Review the estimated 1–2 GB download and give consent before starting. The progress bar shows the current stage, elapsed time and an estimate of time remaining. Network speed and build time affect that estimate. Close Orbit before updating.
- **Orbit.msixbundle** contains the x64 desktop application, its private runtime and the Linux files. It is unsigned and uses the development identity `Orbit.StudyDesktop`. Windows does not install an unsigned bundle directly. A Store submission needs the identity assigned to the app in Partner Center and must pass certification. This release has not been submitted to the Microsoft Store.

The desktop also needs the [Microsoft Edge WebView2 Runtime](https://developer.microsoft.com/microsoft-edge/webview2/). The online EXE checks for it and installs it when missing. The desktop bundle does not include it.

The earlier signed `Orbit.Setup` test bundle contained the setup program. It is a different package from the desktop bundle. The EXE remains a separate download.

## Resources

Allow at least 5 GB free for an online install, plus space for virtual drives, models and any update backup. An 8 GB host is a starting recommendation. A 16 GB host gives more room for larger guests and browser tabs. Linux can use 512 MiB for a shell or 1 GiB and above for graphical apps. The host and Windows also use memory.

The setup shows an estimate before downloading. Nora's optional model is downloaded separately. An update retains a backup of the previous installation, which can contain personal files.

## Build

On x64 Windows, use a committed checkout with Node.js 24, npm, Python 3.11 or later, the .NET Framework compiler and Windows SDK build tools. The desktop bundle also needs the Linux images, QEMU and Node archive in the ignored `cache/` directory. A successful online setup or the project's existing runtime preparation supplies these files. See [INSTALL.md](INSTALL.md) for setup.

Run `npm run installer:windows` for the online EXE. The outputs are `cache/OrbitSetup.exe` and the isolated test executable. Run `npm run package:msix` to stage the desktop and produce `cache/Orbit.msixbundle`. The builder validates the bundle structure and the application entry point. The default identity is for development. To use a different identity, run `python native/store.py --identity NAME --publisher PUBLISHER --publisher-name DISPLAYNAME --version 1.1.0.0` after `npm run desktop:stage`. Use the values assigned in Partner Center for a Store submission.

## Runtime flow

```mermaid
flowchart LR
  Setup[Windows setup EXE] -->|consent and downloads| Install[Per-user Orbit folder]
  Bundle[Desktop MSIX] --> Desktop[Orbit desktop]
  Install --> Desktop
  Desktop --> WebView[WebView2 workspace]
  Desktop --> Server[Local Node server]
  Server --> Linux[QEMU Linux guest]
  Server --> Data[User workspace and drives]
  WebView --> BrowserData[Local browser storage]
```

The packaged desktop starts its own local server and writes user data under the Orbit local application data folder. The web study room runs without Linux. Its statistics are stored in that browser and are separate from desktop data.

## Verification

Run `npm run verify:one-click` to test an isolated install and update. It needs internet and can retain several large test folders. Run `npm run verify:gui` for the Linux graphical guest and `npm run verify:web-room` and `npm run verify:site` for browser checks. See [REPORT.md](REPORT.md) for results and remaining limitations.

After building a bundle, run `npm run verify:bundle -- cache/store-XXXX/app` with the build directory printed by the packager. This starts the packaged Node server using a separate data folder, opens the bundled web pages, searches the catalog and boots the real Linux shell. The test folder is retained under `cache/`.
