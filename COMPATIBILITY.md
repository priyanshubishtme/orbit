# Orbit compatibility

Orbit has a Windows desktop, a browser edition and a local Linux guest. The Linux Store searches Alpine Linux x86-64 packages. A result in the catalog is a package available from Alpine, and does not guarantee that the application will run in Orbit. The store labels the examples exercised in the project tests and marks other packages as unverified.

| Item | Status and requirements |
| --- | --- |
| Windows desktop | Runs on 64-bit Windows with the setup tools and WebView2 described in [INSTALL.md](INSTALL.md). The source kit is unsigned. |
| Linux terminal | Alpine Linux commands run in the guest. The local server offers 512 MiB or larger. Browser mode uses a separate 32-bit v86 guest. |
| XCalc, XClock and XTerm | Bundled X11 apps exercised in the server guest. Choose at least 1024 MiB for graphical Linux apps. |
| Xeyes | Installed, opened and removed in the server guest during tests. It needs guest internet for repository installation. |
| Nano, tree, curl, jq, Links, SQLite | Installed during tests. Nano was opened in XTerm and used to save a file that Orbit Editor read. Full interactive workflows were not tested for every command. |
| Other Alpine x86-64 packages | Unverified. Packages that need unsupported background services, hardware acceleration, graphics APIs or more resources may fail. Internet and sufficient memory are required. |
| Signed custom Alpine APK files | Imports are limited to signed Alpine 3.25 x86-64 packages up to 4 MiB. Installation lasts for the current guest boot. Package lists can be reinstalled with networking. |
| Android APK files | Cannot be installed by the Linux Store. The separate Android companion requires Android Studio and a virtual device, and has not been tested with a real device on this PC. |
| Windows EXE and MSI files | Cannot run inside Orbit's Alpine guest. |
| Debian, Ubuntu and other distribution packages | Not directly installable by Alpine's package manager. Packages for ARM or other architectures cannot run as x86-64 guest binaries. |
| Websites | The Windows browser uses WebView2. The web edition depends on each site's embedding policies. Sign-ins, protected media and external protocols vary by provider. |

The store cannot automatically prove compatibility for arbitrary packages. Check the package's requirements and use a disposable guest for experiments. The guest can reach your local network when internet access is enabled. Save Linux work before restarting. The optional disk and home snapshot need separate backups. See [REPORT.md](REPORT.md) and [TODO.md](TODO.md) for test results and remaining limitations.
