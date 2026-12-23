# Orbit verification

[Orbit on GitHub](https://github.com/priyanshubishtme/orbit) contains the desktop, Linux build recipes, Academy and tests. This update went directly to Orbit main as requested. No new pull request or public deployment was created. Typo was left unchanged.

## What runs

Use [the local server](http://127.0.0.1:4180/) for x86-64 Linux with optional outbound networking, Alpine Store downloads and a disk. Use [the preview](http://localhost:4173/) for in-browser Linux. Both need a running local web service. See [setup and recovery](README.md).

| Resource | Browser | Server |
| --- | --- | --- |
| Default guest RAM | 256 MiB | 1 GiB |
| Selectable guest RAM | 192 to 512 MiB | 512 MiB to 2 GiB |
| Synced regular home files | 1 to 16 MiB | 1 to 16 MiB |
| Additional disk | None | Optional 256 MiB, 1 GiB or 2 GiB |

Guest allocations exclude the host OS, browser and emulator. Peak host RAM was not measured. Files in home are local to a browser profile and origin. Server disks persist separately on the host.

## Evidence

- Rebuilt both Alpine images and the production UI. Tested with Edge and Playwright in disposable profiles.
- The full browser Academy suite rejected all 90 incorrect submissions and accepted all 90 reference solutions. This run preceded the final file importer and focus controls. The lesson definitions and test dispatch stayed unchanged. The server suite separately passed day one through Editor.
- Local server tests exercised 1 GiB and 2 GiB guests, read and wrote a 256 MiB virtual drive and installed Links, nano, jq and tree. The Store UI installed and removed tree. Individual interactive workflows in each package and all disk sizes were not exhaustively tested.
- The final server test retrieved an article, ran an imported Python file, moved it, imported a project with an apostrophe and spaces in its name, skipped a hidden file, ran unittest against the imported module, imported 40 additional sample modules and rejected a duplicate batch.
- Desktop checks exercised tasks, focus restrictions, optional Player access, notes, bookmarks, local retrieval, WAV loading, timestamp notes, Academy notes and installing, using and removing Sketch, Soundscape and Keys. No private media or account content was committed.
- The sequential settings run passed window movement and maximize, profile changes, keyboard shortcut, display options and restoration of the 8 KiB file at 192 and 384 MiB.
- The final sequential browser smoke run passed shell input, Files, Editor, day one, Calculator, Focus, Board, search, JSON download, reload, reset and restore. Running multiple emulator suites together caused reboot timeouts at 90 seconds. Both suites passed separately with a 180-second boot allowance.

## Boundaries

Orbit runs a single local study VM. It does not provide a hosted multi-user Linux service, arbitrary graphical Linux installs, device-wide restrictions or physical storage guarantees. External websites open in host tabs. Tracking measures Orbit foreground time and counts outgoing domains. It cannot measure time spent in unrelated apps or tabs.

The assistant is local retrieval plus explicit web actions. No always-on model or unattended messaging is running. No messages were sent. CodeCrafters is linked externally. No signed-in course extraction was performed. Four additional ChatGPT projects could not be identified, so the import checks used generated fixtures. See [decisions](DECISIONS.md) and [remaining work](TODO.md).
