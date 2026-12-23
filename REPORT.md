# Orbit verification

[Orbit main](https://github.com/priyanshubishtme/orbit) contains the source and tests. Changes were pushed directly to the requested branch. No public site was deployed, no pull request was opened for this update and Typo was left unchanged.

## Run locally

- [Server edition](http://127.0.0.1:4180/) uses QEMU with a 1 GiB default. Choose 512, 1024, 1536 or 2048 MiB. Enable Internet access and reboot with at least 1024 MiB for the graphical Store.
- [Browser preview](http://localhost:4173/) uses v86 with a 256 MiB default. Choose 192, 256, 384 or 512 MiB. This runtime supports the shell and lessons without guest internet.
- Both guests use a browser home limit of 1, 4, 8 or 16 MiB. The server can attach a separate 256 MiB, 1 GiB or 2 GiB persistent disk. The host needs additional memory for Node, the browser, emulation and the local AI model. The model file is about 491 MB. Peak host RAM was not measured.

See [setup](README.md) and the [operations guide](RUNBOOK.md) for installation, recovery and disabling startup.

## Tests on the development computer

### Linux and desktop

- Built the server and browser images and the production frontend. The server guest booted Linux 7.3.9-0-virt x86-64. A timed direct server run reached the guest bridge in 7.43 seconds. This is one measurement, excluding browser startup and package downloads.
- Installed and uninstalled XCalc, XClock and XTerm from Store. Verified nonblank rendered windows and sent a command through the XTerm canvas. Orbit Files showed the file it created. An early screenshot test could mistake a cursor for an application. The final check requires more than 500 bright pixels and tests input.
- Store installed tree, curl, jq, Links, nano and SQLite. The test removed five packages, rebooted with the remaining selection and verified tree --version in the terminal. This checks installation and selection recovery. Full interactive workflows in all six tools were not exercised.
- Server tests ran Python, moved files, imported a folder, skipped a hidden file, ran unittest, imported 40 generated modules, rejected duplicate names and checked a 55,000-byte file after reboot. A stale guest initially broke the sync test. The updated server now uses a versioned guest image.
- Settings tests restored the 8 KiB file at 192 and 384 MiB and verified window controls, keyboard, profile and display settings. The browser smoke run verified terminal input, Files, Editor, day one, Calculator, Focus, Board, launcher search, export, reload, reset and restore. Desktop checks exercised Me, tasks, focus restrictions, bookmarks, Notes, local retrieval, WAV audio, VP8 video, timestamp notes, Sketch, Soundscape and Keys.
- Chromium, Firefox and WebKit passed the HTML preview script-blocking check, stage navigation, keyboard window switching and duplicate-tab guard. Boot, package and media coverage used Edge. The three-engine check was limited to those UI features.
- The disk tool passed a disposable test of interrupted blank allocation, basic FAT32 header validation, backup collision rejection, restore and wrong-size rejection. Checked the existing local 256 MiB drive header without modifying its contents.
- The dependency audit reported zero known vulnerabilities after updating the transitive tar dependency. Generated a [base package inventory](GUEST-PACKAGES.md) from the pinned Alpine archives. See [notices](NOTICES.md) before redistributing binaries.

### Tutor

- Verified the Qwen model digest. Tested CPU generation, recurring schedules, restart recovery, removal and a prompt scheduled in the browser with the tab closed before reading its answer.
- The small model initially hallucinated a meaning for RAM. After adding course retrieval, the repeated closed-tab check correctly described random access memory. Outputs can still be wrong. Do not execute model suggestions without checking them.
- Registered the limited Windows task **Orbit study server** for the current user, explicitly started it and verified the listener and closed-tab generation. A real sign-out, machine reboot and power failure were not simulated. No messages were sent and no test schedule was left behind.

### Academy

The in-browser suite passed 90 correct and 90 incorrect submissions. The pipeline fixture was subsequently bounded to avoid unlimited output from an incorrect buffered solution. The final 64-bit server suite accepted all 90 reference answers and rejected all 90 incorrect answers, including the revised fixture. The server checks also verified that unchanged files were omitted and new files and deletions were transferred. Original staged projects include quoted shell pipelines, RESP2 arrays, loopback TCP message framing, editor undo and HTML previews.

## Limits

The assistant operates only while the host can run its server. The Store supports a curated package list and one fixed X display. Screen time and restrictions cover Orbit. The assistant prepares drafts and has no Gmail or WhatsApp account access. The local browser connector could not read the signed-in CodeCrafters account. Public project overviews informed the structure. The course text, examples and tests are original. See [decisions](DECISIONS.md) and the [scope checklist](TODO.md).
