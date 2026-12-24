# Orbit verification

[Orbit main](https://github.com/priyanshubishtme/orbit) contains the source and tests. Changes were pushed directly to the requested branch. No public site was deployed, no pull request was opened for this update and Typo was left unchanged.

## Windows release verification

The Windows release was built locally and registered in Start and on the Desktop. I opened the release executable, clicked Nori, launched the live YouTube homepage and used Ask Orbit to arrange the browser and assistant side by side. Linux came online. The assistant read 1,024 MiB assigned, 969 MiB usable and 512 MiB available from the server guest at that moment. The app was left running. No account was signed in for these tests.

| Run | Observed result |
| --- | --- |
| `npm run verify:native` | Passed with the Windows test host. Visited MDN and YouTube, observed playback advance, paused and resumed, muted, searched a page, changed tabs, followed popup and history navigation and verified focus closed background sites. The CPU model proposed Files and waited for review. |
| `npm run verify:study` | Passed with an isolated server. Set a front-end goal, added a task, opened Day 71 and the HTTP project, checked failing and passing portfolio pages, switched to Python, paused tracking and opened a lesson with Notes. Added a web shortcut and three Linux files, rebooted, ran Python and shell programs, viewed sandboxed HTML and removed the shortcuts. |
| `npm run verify:desktop` | Passed on rerun, including Chromium, Firefox and WebKit checks, live web media, optional apps, installability, focus, reset and restore, settings, appearance and the project gallery. The separate activity test also passed after adding domain study credit and duplicate-count prevention. |
| `npm test` | Passed, including the 90 positive and 90 negative v86 lesson cases. |
| Server components | Assistant actions, local answers, scheduling, files, graphical apps, Nano, package updates and workstation checks passed. The combined run timed out at library startup. All 12 introductory project checks then passed separately, as did all 90 positive and 90 negative QEMU cases and change-only sync. |
| Release build and audit | Desktop and Start menu shortcuts were created. The web build warned about chunk size. npm audit reported zero known vulnerabilities at test time. |

**Failures and remaining uncertainty.** The web preview originally conflicted with another service and a media check timed out. The isolated preview suite passed in full. One native pause check timed out. After improving multi-player handling, the live playback check passed with an extra audio element present. QEMU occasionally exited before the control channel was ready. Eight standalone boots succeeded and the final native run recovered a real early reset automatically. The underlying intermittent exit remains unresolved. Use Terminal → Retry Linux if startup does not recover. The recovery test also checks that an established session or networked guest is not replayed.

These results combine multiple runs during development. The separately installed Windows version uses the same workspace code with its own profile. The native suite uses an isolated test executable. Compatibility with every third-party site, credential flow, DRM service, Alpine package or hardware configuration has not been established.

## Run locally

- [Server edition](http://127.0.0.1:4180/) uses QEMU with a 1 GiB default. Choose 1024, 1536 or 2048 MiB. Display includes three offline X11 programs. Enable Internet access and reboot to install other packages.
- [Browser preview](http://localhost:4173/) uses v86 with a 256 MiB default. Choose 192, 256, 384 or 512 MiB. This runtime supports the shell and lessons without guest internet.
- Both guests use a browser home limit of 1, 4, 8 or 16 MiB. The server can attach a separate 256 MiB, 1 GiB or 2 GiB persistent disk. The host needs additional memory for Node, the browser, emulation and the local AI model. The model file is about 491 MB. Peak host RAM was not measured.

See [setup](README.md) and the [operations guide](RUNBOOK.md) for installation, recovery and disabling startup.

## Tests on the development computer

### Integrated desktop verification

- Rebuilt the two guest images and production client. Ran all 90 positive and 90 negative lesson checks in each runtime. The QEMU run also passed change-only sync. Checked 418 public stages and ran each of the twelve first-stage fixtures. The rest of the imported material uses manual review.
- Opened live Wikipedia results and embedded articles, navigated browser tabs, bookmarked a page and made a source note. Verified an actual YouTube lecture advanced in Edge and stopped on minimize. Separately checked invalid URLs, video search, timestamp handling, saved links and fallback URL construction using test frames. Other videos may behave differently.
- Exercised all six optional apps. Installed and removed Board, filtered installed apps and checked a 390-pixel view. Used the YouTube launcher alias and placed Player and Academy alongside Notes without losing the open note.
- Installed Nano through the Store on the rebuilt guest. Started it through Launcher, sent text and Ctrl+O to XTerm, opened the resulting file in Editor and removed the package. Rechecked XCalc, XClock, XTerm, the six terminal packages and selection recovery. A socket handshake was rejected during reload. The retry reconnected and tree ran successfully after boot.
- Checked the daily brief, next lesson, notes, focus, task completion, a previous Board import and persistence after reload. Verified local domain totals exclude a background tab, pause tracking and clear history. In a 2,048 MiB guest the kernel reported 1,976 MiB usable. Available memory varied. Tested both Settings and Assistant against the running kernel.
- Verified the local model digest, generated a reply on CPU, saved it in Notes and completed a scheduled prompt with the tab closed. Retested after restarting the service. No third-party messages were sent.
- Simulated a broken VM connection and verified the recovery controls and retry. The Windows task initially left a child server running when stopped. Updated the task, then verified that stopping it released the listener and that a cold and a warm launch worked. The task remained running after the tests. A full Windows reboot was outside the test.
- Edge reported no installation errors and decoded the app icon on the preview and local server. Verified the four web app shortcut URLs. No application was installed into the owner’s browser profile by the tests. npm audit reported zero known vulnerabilities at test time.

### Earlier workstation checks

- Both guest images and the production client built. Vite warned about the size of the lazy-loaded project library. It loads on demand from Academy.
- Tested Settings → Linux Update in a disposable guest. Alpine reported 28,650 distinct packages at test time. Verified a fresh guest could search without a manual index refresh. Checked and applied the available upgrades, searched for XEyes, installed it, opened its display and removed it. An earlier removal also removed shared libraries. After protecting bundled dependencies, XTerm reopened after removal.
- Verified all four themes and eight wallpaper previews, restored selections after reload, launcher keyboard search, desktop shortcuts, focus restrictions and switching projects at phone width. Verified model status, HTML starter, phone preview, replace all, line navigation and wrapping.
- Verified all 418 imported stages across 12 projects render, navigation works and review progress survives reload. Compared the open editor with the 12 imported Python starters. Each first-stage check passed with a local fixture in QEMU. Later imported stages rely on manual review. The full GPT-2 weights, external peer networks and remote course services were outside these tests.
- Day 40 of the browser suite hit the 20-second test limit under load. After increasing it to 45 seconds for the 32-bit emulator, days 40–90 passed on rerun. Days 1–39 passed on the initial run.

### Linux and desktop

- Built the server and browser images and the production frontend. The server guest booted Linux 7.3.9-0-virt x86-64. A timed direct server run reached the guest bridge in 16.61 seconds with bundled graphics. This is one measurement, excluding browser startup and package downloads.
- Opened the bundled XCalc, XClock and XTerm with guest networking disabled. Verified nonblank rendered windows and sent a command through the XTerm canvas. Orbit Files showed the file it created. An early screenshot test could mistake a cursor for an application. The final check requires more than 500 bright pixels and tests input.
- Store installed tree, curl, jq, Links, nano and SQLite. A reload stalled on one run. Added bounded retries during the initial VM handshake. The rerun removed five packages, rebooted with the remaining selection and verified tree --version in the terminal. This checks installation and selection recovery. Full interactive workflows in all six tools were not exercised.
- Server tests ran Python, moved files, imported a folder, skipped a hidden file, ran unittest, imported 40 generated modules, rejected duplicate names and checked a 55,000-byte file after reboot. A stale guest initially broke the sync test. The updated server now uses a versioned guest image.
- Settings tests restored the 8 KiB file at 192 and 384 MiB and verified window controls, keyboard, profile and display settings. The browser smoke run verified terminal input, Files, Editor, day one, Calculator, Focus, Board, launcher search, export, reload, reset and restore. Desktop checks exercised Me, tasks, focus restrictions, bookmarks, Notes, local retrieval, WAV audio, VP8 video, timestamp notes, Sketch, Soundscape and Keys.
- Chromium, Firefox and WebKit passed the HTML preview script-blocking check, stage navigation, keyboard window switching and duplicate-tab guard. Boot, package and media coverage used Edge. The three-engine check was limited to those UI features.
- The disk tool passed a disposable test of interrupted blank allocation, basic FAT32 header validation, backup collision rejection, restore and wrong-size rejection. Checked the existing local 256 MiB drive header without modifying its contents.
- The dependency audit reported zero known vulnerabilities after updating the transitive tar dependency. Generated a [base package inventory](GUEST-PACKAGES.md) from the pinned Alpine archives. See [notices](NOTICES.md) before redistributing binaries.

### Tutor

- On the final desktop, pressed Enter to generate a local answer, saved the exact response to Notes and searched lessons separately. A second scheduled question completed with the browser tab closed. The static edition hid the assistant.

- Verified the Qwen model digest. Tested CPU generation, recurring schedules, restart recovery, removal and a prompt scheduled in the browser with the tab closed before reading its answer.
- The small model initially hallucinated a meaning for RAM. After adding course retrieval, the repeated closed-tab check correctly described random access memory. Outputs can still be wrong. Do not execute model suggestions without checking them.
- Registered the limited Windows task **Orbit study server** for the current user, explicitly started it and verified the listener and closed-tab generation. A real sign-out, machine reboot and power failure were not simulated. No messages were sent and no test schedule was left behind.

### Academy

The in-browser suite passed 90 correct and 90 incorrect submissions. The pipeline fixture was subsequently bounded to avoid unlimited output from an incorrect buffered solution. The final 64-bit server suite accepted all 90 reference answers and rejected all 90 incorrect answers, including the revised fixture. The server checks also verified that unchanged files were omitted and new files and deletions were transferred. Original staged projects include quoted shell pipelines, RESP2 arrays, loopback TCP message framing, editor undo and HTML previews.

## Limits

The Windows host supports ordinary HTTPS sites in its own tabs. The web edition relies on embedding permissions. External tabs are outside Orbit. The assistant supports explicit actions and local study questions. It operates only while the host can run its server. The Store accepts Alpine package names and has one fixed 680 × 420 X display. Package updates last until reboot. Compatibility varies with graphics, services, disk and memory needs. Screen time and restrictions cover Orbit. The assistant prepares drafts and has no Gmail or WhatsApp account access. The local browser connector could not read the signed-in CodeCrafters account. The imported library uses public MIT-licensed sources. The 90-day path and the Linux checks are original. No private submissions, hosted graders or account progress were copied. See [decisions](DECISIONS.md) and the [scope checklist](TODO.md).
