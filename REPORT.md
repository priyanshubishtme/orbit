# Orbit verification

## Windows downloads and study room

- The online EXE now asks for download consent and shows the current stage, elapsed time and estimated time remaining. The estimate can change while downloads and builds run.
- The separate x64 desktop MSIX bundle contains Orbit and its Linux runtime. It is unsigned and uses a development identity. It has not been installed through the Microsoft Store or submitted for certification. The older signed test bundle contains Orbit Setup.
- The setup page offers both downloads. The hardware guide now shows the suggested guest share of host RAM. This is a planning estimate and does not measure current memory use.
- The web room adds Observatory and Harbor studio and a direct entry to the circle leaderboard. The leaderboard uses self-reported completed focus minutes. Real cross-network voice and large public deployments still require independent testing.

### Checks performed

- `npm run verify:one-click` passed an uncached online install, update, data preservation and unmanaged-folder checks in an isolated folder on the development PC. The graphical Linux check also passed from that installed copy. WebView2 was already present. A separate clean Windows PC and the missing-WebView2 path remain unverified.
- The uncached run spent roughly 17 minutes downloading the 199 MB QEMU archive from its upstream host on this connection. Linux packages, npm dependencies and compilation add time. The installer displays the transfer stage and estimated time left.
- `npm run verify:gui` rendered XCalc, XClock and XTerm in the Linux guest.
- The desktop bundle built and its package structure and entry point were checked. The staged runtime served the web pages and catalog, booted Linux and ran `uname -m` and a shell command. The full installed MSIX lifecycle remains unverified.
- `npm run verify:web-room` passed room interactions and layout checks at 320, 390, 768, 1100 and 1440 pixels.
- `npm run verify:site` passed in Chromium, Firefox and WebKit, including the memory guide and download links.
- `npm run verify:club` passed with eight simulated participants. Local synthetic and physical microphone checks passed for packet flow, mute and hang-up. The published room passed its two-client live smoke test. These tests used one computer and do not establish cross-network audio quality.
- The [Windows release](https://github.com/priyanshubishtme/orbit/releases/tag/orbit-desktop-1.1.0) contains the EXE and desktop bundle. Both download URLs responded successfully. The [live setup page](https://priyanshubishtme.github.io/orbit/setup.html) serves the new links.

## Web circle release evidence

**Status — limited beta.** One Windows PC and one active Wi-Fi route were available. Independent-provider speech testing, mobile handoff and service-wide concurrency remain unverified. Follow the [two-network acceptance check](CIRCLE-TESTING.md) before describing this as production-validated.

| Test | Observed result |
| --- | --- |
| Physical microphone, two Edge sessions, local ICE only | 82 incoming audio packets per end and zero reported loss in the final sample. Mute, unmute, remote hang-up and decline passed. Playback was muted to avoid feedback. No recording was saved. |
| Synthetic media and isolated signaling | Checked packet diagnostics, caller and recipient track release, guest-to-guest decline through the host, permission denial and signaling loss. |
| Published GitHub Pages, synthetic audio | Two disposable sessions exchanged a chat message and audio via public signaling. Check audio showed 87 and 88 packets received with zero reported loss. Both routes were host to host. Hang-up and decline released capture. |
| Local concurrent burst | 64 browser clients in eight circles, 56 WebRTC data links. All 6,144 expected deliveries including sender echoes passed across three bursts. End-to-end burst completion took 169, 162 and 173 ms. Joining took 11.2 seconds. |
| Local sustained traffic | 32 clients in four circles over 130.2 seconds. Verified 30,720 deliveries including sender echoes across 30 bursts and 20 guest rejoins. The 95th percentile burst took 139 ms and the maximum took 144 ms. Minimum sampled free host memory was 1,265 MiB. |

The concurrency test used a local signaling harness and shared one browser storage context per circle. It did not send load to PeerJS Cloud. The 128-client and 96-client attempts reached 88 and 72 connected clients respectively before the memory guard aborted setup. Earlier sustained runs with 48, 32 and 16 clients stopped under memory pressure. None of those partial runs counts as a pass. The final 32-client run completed with a bounded wait for free memory enabled. These measurements apply to this machine and scenario. Service capacity remains unknown.

The original decline test exceeded five seconds while the caller still held a microphone track. The fix sends a call-specific end signal through the existing data channel. The host now applies separate limits to individual senders and aggregate downstream traffic. Incoming calls attach their connection monitor after answering, when the media transport is available.

## Web study room

- The web room offers nine scenes and six characters. Tested selecting a homepage scene, switching to the original Sunroom, hiding tools, reloading, moving and resizing board pins, image upload, task completion, stage progression, rewards and the 365-day heatmap.
- Edge layout checks at 320, 390, 768, 1100 and 1440 CSS pixels verified that main room controls were reachable. Site checks passed in Chromium, Firefox and WebKit.
- Four-seat and eight-seat tests used isolated browser contexts on one computer with public signaling. Checked overflow rejection, group messages, races, winner updates, simulated microphone tracks, mute, reports, removal and disconnect. This does not measure concurrent circle capacity or real network reliability.
- With 365 seeded sessions and fourfold CPU throttling, 60 synchronous arrow events took 950 ms median before caching and 83 ms median on the final layout across three runs each. Initial DOM size fell from 1,148 to 383 elements. This measures handler work, excluding deferred writes and final screen presentation. It is not a device frame rate.
- A 390-pixel Edge test changed room and character, added a note and task, completed a timed session, reloaded persistent state, checked the charts and horizontal fit, and exchanged a message between two local pages. The existing desktop Linux and app code was unchanged. Cross-network calls and audible voice quality remain untested.

## Published beta and web preview

- A [signed MSIX test bundle](https://github.com/priyanshubishtme/orbit/releases/tag/orbit-msix-test-894ec12) is available beside the Windows source kit. Its SHA-256 is `9f54df7720f705c7d578c3712190eaff3414f3e1ec1639036cdda1c41ee234d0`. The signature verified, the bundled EXE hash matched the previously tested online installer, and Windows lists `Orbit.Setup` as installed on the developer PC. The signer is a self-signed test certificate, trusted locally. An independent Windows device needs explicit certificate trust. Launching Setup from the MSIX, a fresh machine install and cross-network voice remain untested.

- An unsigned installer build exists in a [GitHub prerelease](https://github.com/priyanshubishtme/orbit/releases/tag/orbit-setup-beta-894ec12). The public setup page now links only to the Windows source kit while the signed installer is being prepared.
- The website preview opens the same on-demand WebGL room renderer as the desktop, with scene selection and movement controls. Chromium, Firefox and WebKit passed the production-site preview tests, including movement, settings and reset. The preview does not boot Linux or connect to a partner.
- Canva imported a draft of the website for editing. The draft needs a visual review because image-to-design text recognition can introduce errors. No Canva edits were published to the site. Figma tools were unavailable in this session.
- The full `npm test` suite passed, including the 90-day positive and negative checks. `npm run verify:room` passed the local room and partner tests. `node room-microphone-test.mjs --stun` sent real microphone packets with the production STUN configuration and stopped capture on disconnect. Both peers were on this PC and the selected route was host-to-host. This does not establish a connection across independent networks or verify audible quality.
- Linux GUI verification rendered XCalc, XClock and XTerm. Nora verification ran local inference, Linux app actions and a scheduled question. WebView2 setup fixture tests, private Node runtime checks, desktop actions and a real microphone packet test from the Windows host also passed.
- The private partner focus board was tested with two local contexts. Sharing, sorting, milestone display, withdrawal and clearing on disconnect passed. Scores are self-reported. There is no public leaderboard or hosted multi-user room directory.
- The latest experimental installer contains the private focus board. Its isolated seeded install and update fixture passed, including preservation of personal, drive and project sentinel files. The new release uses the same online dependency provisioning as the earlier fresh-install test.

## Experimental Windows installer

- The experimental online installer embeds pinned Node 24, Python 3.13, 7-Zip and its source. It downloads QEMU, guest packages, npm packages and missing WebView2 at setup time. It uses a staging folder, refuses unmanaged destination folders and an active Orbit desktop or port, and retains the old installation as a backup on update. It is unsigned and requires internet; it is not an offline installer.
- A fresh test invocation with Node 24.12 and Python 3.13.13 and no preloaded Orbit dependencies downloaded QEMU and npm packages, built both Linux guests and the desktop, and exited successfully. From that installed copy, isolated tests with the bundled Node and QEMU rendered XCalc, XClock and XTerm, and the WebView2 Focus website test passed after one guest startup retry. A separate seeded install and subsequent update preserved personal, drive and project sentinel files; a corrupt source payload and an unmanaged destination were rejected without changing existing files. The bundled Node also loaded the local AI CPU backend. These tests ran on the developer's existing PC with WebView2 already installed, without creating shortcuts; they are not a clean-Windows test.
- After repinning to Node 24.24 and Python 3.13.17, an update from the prior test installation preserved the same personal, drive and project files; the new runtime versions were confirmed. The updated installation's isolated QEMU guest rendered XCalc, XClock and XTerm. The automated install/update fixture also passed with seeded dependencies. The updated pins have not yet been tested in a fresh install on a clean Windows machine.

## Study-room desk

- The existing study room now has a local desk arrangement. Plant, lamp and books can be moved with pointer dragging or arrow keys, survive reload and return to their starting positions with Reset. A simple local WebGL room lets users move and turn with buttons or keyboard; its furniture and scenery follow the desk arrangement. Responsive widths, task and vision-board persistence, rendered 3D geometry and movement, and Focus recovery passed. Two local browser contexts exchanged chat and opt-in synthetic audio over WebRTC; the test checked packets received, permission denial, microphone shutdown and disconnect. Real microphones, Windows WebView2 prompts and cross-network calls remain untested. A public leaderboard and hosted rooms have not been implemented.
- A subsequent local test used this PC's real default microphone in two disposable Edge contexts. The receiving peer got audio packets and the capture track ended on disconnect; no recording was saved. The test did not assess audible quality, Windows WebView2 permission prompts or a connection between independent networks.
- A separate disposable Windows WebView2 host sent real microphone packets to a local Edge peer and stopped capture on disconnect. The test harness granted permission to its loopback origin, so it did not test the real permission prompt. It did not record audio, assess audible quality or use independent networks.

## WebView2 setup

- Source-kit setup now detects the Microsoft WebView2 Evergreen Runtime in the documented Windows registry locations. If absent, it downloads Microsoft's bootstrapper, verifies a valid Microsoft Authenticode signature, runs it and checks that the runtime was registered. The read-only prerequisite checker reports whether the runtime is present.
- The existing-runtime check detected the installed runtime on this PC. Automated tests simulated an existing runtime, a missing runtime, rejected signatures, a failed installer and an installer that did not register the runtime. They did not perform a real install or update on a clean machine; the one-click Orbit installer is still outstanding.
- Source-kit setup and a repeat setup passed in an isolated folder without creating shortcuts. The fixture used preloaded Node modules, QEMU, cached guest inputs and this PC's already-installed WebView2. Its personal and virtual-drive sentinel files remained unchanged. After the repeat setup the QEMU guest rendered XCalc, XClock and XTerm. This was not a clean-PC test or an update from an older Orbit version.

## Windows runtime preparation

- The Windows host now prefers `runtime/node.exe` inside the Orbit folder when present, while source checkouts continue to use Node on PATH. A Windows test copied Node to an isolated folder and successfully ran it with PATH empty, then checked the source-checkout fallback. The host test build compiled.
- The isolated Windows desktop verification passed in-app browsing, YouTube playback, a local Nora response, the reading list and Focus teardown. QEMU exited before the control channel on two attempts and recovered on a subsequent attempt; the underlying startup issue remains open. This change alone does not provide an installer or bundle a runtime.
- A separate disposable fixture copied the tracked project, production build, installed Node modules, QEMU files and Linux guest inputs into an ignored folder. With PATH limited to Windows System32 and `QEMU` unset, its private Node started its private QEMU and the graphical guest test rendered XCalc, XClock and XTerm. The test still used this PC's Edge installation and preexisting build inputs; it did not test an installer or a fresh Windows machine. `npm run verify:portable-fixture` reproduced the result from a new fixture. Its first scripted attempt failed in `Expand-Archive`; switching to Windows tar fixed extraction and the full rerun passed.

## Landing page and preview

- The homepage now keeps the introduction, feedback and FAQ; requirements, setup, and developer information have separate pages. Existing homepage links to setup and engineering sections redirect to their dedicated pages. The FAQ is the last homepage section before the footer. An unconfigured Google Forms link is hidden, while the GitHub feedback draft remains available.
- The preview's session chart reflects the current preview timer and task state. It updates while the timer runs and resets with the preview. Chromium, Firefox and WebKit checks covered the page split, old links, mobile widths, feedback, setup controls, preview chart, reset and workspace-storage isolation. The homepage and developer layout were also visually inspected on this computer.

## Homepage and guide refinement

- The landing page has compact section navigation, an FAQ, clearer Windows and Android setup instructions, and a single memory selector before the download. The dedicated setup and requirements URLs remain available. The web preview now includes a temporary study-room goal and scene controls alongside tasks, lessons, settings, notes and a timer. None of the preview starts Linux or accesses an installed profile.
- The site test covers the FAQ, preview study room, task completion, theme changes, reset, separate page navigation, viewport widths and storage isolation in Chromium, Firefox and WebKit. The redesigned homepage and preview were also inspected at desktop size. The existing Windows kit is not a self-contained installer and still needs separately installed prerequisites; a fresh-PC one-click installation has not been implemented or tested.

## Website and Windows kit update

- The homepage now introduces Focus, local Linux and guided study, with a direct route to setup and contribution links. The setup page includes a RAM guide. The preview uses the same Orbit mark and offers temporary My day tasks, a sample Linux explanation, settings, notes and a focus timer. Preview data is separate from an installed Orbit workspace and is cleared on reload.
- The rebuilt site passed navigation, settings, preview task and lesson interactions, reset, responsive widths and workspace-isolation checks in Chromium, Firefox and WebKit. The Windows kit was built from a clean source commit and inspected: it includes the unsigned host executable, WebView2 files and notices, source and installation instructions; it excludes generated guests, model weights and installed dependencies. A fresh installation on a separate PC was not tested. Setup and its prerequisites remain necessary.

## Study room and partner session

- The Study room uses the existing Focus timer and daily task list. Scenery, task completion and vision-board notes survived reload. Tests covered widths from 320 to 1280 pixels. The room reports local activity estimates rather than operating-system-wide screen time.
- Two independent browser contexts exchanged an invite and reply over a real WebRTC data channel, sent messages in both directions, rejected an invalid code, rendered markup as text and cleared messages when disconnected. The automated test used local peers without a STUN server. Cross-network operation, NAT restrictions and relay availability were not tested. The feature supports one invited partner, not public discovery or persistent accounts.
- On the updated Windows host, Focus can reopen exact HTTPS hosts added in Me before a session. A native WebView2 test exercised allowed navigation, blocked typed addresses, page-originated navigation and a popup, restored the list after reload, and restored normal browsing after Focus. The test debugger disconnected when the last website view was recreated, so the test now reconnects. Embedded frames, external apps and browser mode are outside the Windows host's Focus list.
- The complete `npm test` run passed all 90 reference and incorrect browser-guest submissions after the study room changes. The room, partner connection, responsive Focus and published-site checks also passed. A staged Windows build is available locally while an earlier desktop remains open.
- The selected design was informed by [Obsidian’s overview of local notes](https://help.obsidian.md/getting-started), [Notion’s guides](https://www.notion.com/help/guides) and [Forest’s focus timer](https://www.forestapp.cc/). Orbit's own implementation uses user-controlled tasks, notes and a timer without a forced streak or automatic penalty for taking a break.

## Study workflow and site update

- The site now has dedicated [installation](https://priyanshubishtme.github.io/orbit/setup.html), [requirements](https://priyanshubishtme.github.io/orbit/requirements.html), [preview](https://priyanshubishtme.github.io/orbit/preview.html) and [developer](https://priyanshubishtme.github.io/orbit/developers.html) pages. Existing links to the landing page and its sections remain available. Chromium, Firefox and WebKit checks covered each page, its navigation and the preview.
- Me places today's tasks and Focus controls before the longer roadmap and activity reports. A browser test checked task completion across reload. Linux settings now show which configuration is running and when changes need a reboot. A test checked that the Editor keeps an unsaved draft when a settings restart is requested.
- The Linux server suite exercised terminal commands, a Python file opened and run in Editor, home persistence, XCalc, XClock, XTerm, Nano and several Alpine packages. It installed, opened and removed Xeyes, and verified that a selected package reinstalled after a networked reboot. The full suite includes additional course and project checks.
- An Editor connection message now explains when Linux is starting or offline and provides access to Terminal recovery. The startup issue described below is still being investigated. Compatibility with every Alpine package and every website cannot be inferred from the tested examples.
- The complete server suite subsequently passed all 90 correct and incorrect lesson submissions and the change-only sync check. The desktop suite passed browser, recovery, terminal, file, editor, app, appearance and storage checks. The package import test rejected invalid bytes, installed and removed a signed X11 app, and installed and exported a two-package list.

## Current development update

- The 90-day QEMU suite accepted all 90 reference answers and rejected all 90 incorrect submissions in the latest run. Earlier v86 checks are recorded below.
- The local 1.5B and 0.5B Qwen models each generated an answer in a switching test. A provider test verified a loopback request, cancellation, text rendering and key disposal. Providers require a compatible endpoint and may charge for use.
- Keys was tested with its original instrumental loops, song-line practice, imported recordings and custom text. Player's offline audio, playback controls, markers, export and deletion passed. Recordings are stored separately from workspace backups.
- Notes templates, checklist editing, imports and duplication passed. The study library's source exercise and Notes workflow passed. The overview was tested at widths from 320 to 1366 pixels, including Focus restrictions.
- The Windows host's full-screen controls, download panel, YouTube playback and Linux controls passed. Android SDK detection and the missing-tools guidance passed. A real Android emulator boot, APK install and file transfer remain untested on this PC.
- In a 512 MiB Linux guest with browser CPU throttling and two reported CPU threads, desktop-ready time was 7.0 seconds before and 5.9 seconds after the changes in individual runs. Downloaded resources decreased by about 351 KiB. These are single-run observations on this PC, not physical low-end device benchmarks.
- The download site passed Chromium, Firefox and WebKit checks after the feedback form was added. Browser access was unavailable to publish the requested Google Form. A script is included and the site provides a GitHub feedback draft for review before posting.
- A generated VP8 test sample failed to open in one desktop suite under concurrent testing. The subsequent isolated desktop suite passed VP8 playback, backup and restore, Notes, Keys and the other desktop checks. The current PC has also shown intermittent QEMU exits before the control channel opens. Startup recovery is bounded and the underlying cause remains unresolved.

[Orbit main](https://github.com/priyanshubishtme/orbit) contains the source and tests. The [download and developer page](https://priyanshubishtme.github.io/orbit/) and [limited web preview](https://priyanshubishtme.github.io/orbit/#preview) are published on GitHub Pages. The [Windows source ZIP](https://github.com/priyanshubishtme/orbit/archive/refs/heads/main.zip) contains the setup script. Downloading it does not install a signed executable.

## December 24 update

- The deployment reads a validated ZIP URL and release version at build time from an isolated Neon project. I checked the schema on a test branch before initializing the main branch and verified the public page in Edge. Only the static site and its assets go to `gh-pages`. Desktop users need no database credentials. The server and personal information remain on the PC.
- On x64 Windows, allow 8 GB of host RAM for a first installation and preferably 16 GB for a larger guest, multiple websites or model use. These are recommendations, not measured host minimums. Linux defaults to 1024 MiB and supports 512, 1024, 1536, 2048 or 4096 MiB. 512 MiB excludes graphical Linux apps. The CPU model download is 491,400,032 bytes. Plan for extra memory beyond the download size.
- The new website tests passed in Edge, Firefox and WebKit. They checked controls, keyboard exit, reset, notes, clock, timer, isolation from saved data and the absence of server requests. The static preview has no terminal, package installation, real web browser or model inference.
- The Windows test executable reached Google, YouTube, Wikipedia, MDN, Master.dev and DataCamp. Playback advanced. The tests exercised media controls, the new reading list, in-app popups, side-by-side Nora, full screen and Focus closing external pages. No live personal browser data was used.
- The local model was downloaded and verified twice against the pinned hash. I tested refusal of invalid downloads, duplicate suppression, cancel, retry, streaming, questions with follow-up history, clearing the conversation, early stop, saving answers, and scheduled generation after closing the Orbit tab. Nora opened XCalc, searched for Xeyes and switched between Linux sessions. The small model can give wrong answers.
- A Linux test retained a shell variable across three X11 displays, closed one app and created a file from the original shell. Nano wrote a document that Editor read. The new import test rejected invalid bytes, opened and removed a signed Xeyes archive and round-tripped a tree and jq package list. The separate 2 GiB and 4 GiB drive checks passed. No generated guest image ships in Git.
- All 90 correct and 90 incorrect submissions were tested separately on v86 and QEMU. The twelve public projects passed first-stage checks, and all 418 descriptions rendered. The 22 web and science labs passed. Concurrent stress initially timed out on the browser pipeline and portfolio exercises. Both passed on rerun with the same answer checks. The portfolio test now allows the guest time to return its result.
- The desktop suite passed in full on rerun, including app installs, keyboard, backup, reset, restore, sandboxing, media, navigation, privacy, limits and 192 and 384 MiB guest boots. Focus was tested from 320 to 1210 CSS pixels and at desktop size. The reduced-effects setting was checked in a browser fixture. The storage test used an actual 512 MiB QEMU guest. No physical low-spec PC benchmark was performed.
- An early diskless QEMU exit recovered on retry during the live host test. Six further diskless boots all reached the control port. The underlying intermittent failure has not been isolated. I left the active user workspace and host process alone. Relaunch the updated server and desktop after saving work.
- [Typo PR #1](https://github.com/priyanshubishtme/typo/pull/1) targets `beta` and remains unmerged. The cleanup branch retains all eleven newer beta commits. Titan Hunt files and the profile service have no diff. Typo built, all 30 unit tests passed and all eight Titan Hunt missions passed in Edge, including reload, mobile width, modifiers and blind typing.


## Earlier Windows release checks

The local install command ran with `--model`, verified the model and created the Desktop and Start shortcuts. The release was built again after the last code changes. I started it with `npm run desktop`. Both Orbit and QEMU were running and responsive. Automated website and AI checks used the separate test executable and disposable profiles.

| Area | Observed result |
| --- | --- |
| Linux and storage | `verify:storage` passed. A 512 MiB guest wrote files on isolated 2 GiB and 4 GiB disks. A new guest read them after reboot, including a 4 GiB RAM guest on the larger disk. Linux reported 465 MiB usable at 512 MiB assigned and 3,923 MiB usable at 4 GiB. |
| Browser and Nora | `verify:native` passed. Google returned the test search in a native tab. YouTube advanced, paused, resumed and muted. MDN, Master.dev in full screen and DataCamp opened. Tab controls, favorites, popup routing, activity, split view, RAM query and focus teardown passed. The CPU model proposed opening Files and waited for review. No account or paid-content flow was tested. |
| Core lessons | `npm test` on v86 and `node linux-test.mjs` on QEMU each rejected 90 incorrect submissions and accepted 90 reference solutions. The QEMU test also verified incremental file sync. |
| New project paths | `verify:labs` ran 12 data science problems and 10 web structure checks on 512 MiB Linux. All 22 starters failed and all 22 fixtures passed. The 100 daily web steps include design work and self-review. They are not 100 separately graded tests. |
| Study and profile | `verify:study` passed, including goals, portfolio testing, custom sites and running saved Linux applications after restart. `verify:studios` checked a domain limit, a data science goal, editing, grading, progress and a web checklist. `verify:tools` checked the tour, weekly review, document formatting and export, cards, CSV statistics, sanitized Markdown and highlighted code. Both new UI suites passed again on the final build. |
| Desktop | `verify:desktop` passed on rerun. Covered the browser engines, navigation, live media, keyboard, window controls, profile, 192 MiB restore, personal tracking, split view, installability, themes and 418 imported stage pages. The nine-app Store count and installed filters were rechecked after Documents landed. |
| Linux software | Xcalc, Xclock and Xterm rendered. Store indexed 28,632 packages at build time. An Alpine update and the search, installation, launch and removal of Xeyes passed. Installed tree, curl, jq, Links, Nano and SQLite. A reboot restored tree and produced a version file. Nano saved text through XTerm and Editor read it back. |
| Server | Ran the component tests across multiple passes. Commands, local generation, scheduled answers with the page closed, Wikipedia, folder import, unittest discovery, duplicate prevention and multi-chunk persistence passed. The twelve public CodeCrafters starters and their first-stage checks passed. Later stages remain self-reviewed. |
| Setup | Built server images from an empty download folder, checked all 17 browser download hashes against upstream, verified and extracted the pinned QEMU package into a separate folder and ran its version command. The main install used this computer’s existing dependencies. A clean Windows installation was not tested. |

### Failures and retests

The original combined server run timed out during Python test discovery under load. Guest tests now have a 45-second budget and the file suite passed. Nano initially saw a black framebuffer before X11 was ready. It now waits for visible content and the test waits for input delivery. A package test hit a startup timeout and a subsequent run found the server down. After restarting the local server, the installation and reboot test passed. A VP8 timing failure passed on a full desktop rerun. A blocked site initially closed Browser, so the web edition now rejects the navigation before changing history. The revised UI test passed.

QEMU can occasionally exit early. Recovery is bounded, excludes mounted drives after connection and stops after input or control traffic. For a networked guest an ambiguous connection loss after opening requires manual recovery. The separate recovery test passed after this change. Use Terminal → Retry Linux when necessary. The production build warns about the size of the dynamically loaded course library. Local model loading reports a tokenizer warning and the model can give incorrect answers.

## Run locally

- [Server edition](http://127.0.0.1:4180/) uses QEMU with a 1 GiB default. Choose 512, 1024, 1536, 2048 or 4096 MiB. At 1 GiB and above Display includes three offline X11 programs. Enable Internet access and reboot to install other packages.
- [Browser preview](http://localhost:4173/) uses v86 with a 256 MiB default. Choose 192, 256, 384 or 512 MiB. This runtime supports the shell and lessons without guest internet.
- Both guests use a browser home limit of 1, 4, 8 or 16 MiB. The server can attach a separate 256 MiB, 1 GiB, 2 GiB or 4 GiB persistent disk. The host needs additional memory for Node, the browser, emulation and the local AI model. The model file is about 491 MB. Peak host RAM was not measured.

See [setup](README.md) and the [operations guide](RUNBOOK.md) for installation, recovery and disabling startup.

## Earlier tests on the development computer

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

The Windows host supports ordinary HTTPS sites in its own tabs. The web edition relies on embedding permissions. External tabs are outside Orbit. The assistant supports explicit actions and local study questions. It operates only while the host can run its server. The Store accepts Alpine names, short package lists and signed Alpine APKs up to 4 MiB. Display supports two or three sessions with sizes up to 1280 × 720. Package updates last until reboot. Compatibility varies with graphics, services, disk and memory needs. Screen time and restrictions cover Orbit. The assistant prepares drafts and has no Gmail or WhatsApp account access. The local browser connector could not read the signed-in CodeCrafters account. The imported library uses public MIT-licensed sources. The 90-day path and the Linux checks are original. No private submissions, hosted graders or account progress were copied. See [decisions](DECISIONS.md) and the [scope checklist](TODO.md).
