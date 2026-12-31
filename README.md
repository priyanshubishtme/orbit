# Orbit

The [Windows setup page](https://priyanshubishtme.github.io/orbit/setup.html) offers the online EXE and a separate desktop MSIX bundle. The desktop bundle is unsigned and uses a development identity. Store publication requires the publisher's Partner Center identity and certification. See [Windows packaging](WINDOWS-PACKAGING.md) for the distinction and build steps.

**Where to start**

Start with one study session and a local note. Check that progress survives a restart before importing more material. If distributing a build, review [component notices](NOTICES.md) and bundled software separately.

[Download and setup](https://priyanshubishtme.github.io/orbit/) · [Interactive web preview](https://priyanshubishtme.github.io/orbit/#preview) · [Windows source ZIP](https://github.com/priyanshubishtme/orbit/archive/refs/heads/main.zip) · [Developer guide](https://priyanshubishtme.github.io/orbit/#developers)

[Installation](https://priyanshubishtme.github.io/orbit/setup.html) · [Requirements](https://priyanshubishtme.github.io/orbit/requirements.html) · [Preview page](https://priyanshubishtme.github.io/orbit/preview.html) · [Developer page](https://priyanshubishtme.github.io/orbit/developers.html)

## Web study room

For voice troubleshooting, select **Check audio** during a call. Compare sent and received packet counters a few seconds apart. The [circle testing guide](CIRCLE-TESTING.md) explains the physical microphone check, isolated traffic tests and two-network acceptance procedure. See [verification results](REPORT.md) for coverage and limitations.

The [homepage guide](https://priyanshubishtme.github.io/orbit/#room-guide) covers focus, quests, group chat, one-to-one calls, reports, decorations and stats. Preview four free scenes before entering one. **Hide tools** keeps the timer accessible while clearing the toolbar and pins.

Run `npm run verify:club` for the eight-seat network test, `npm run verify:web-room` for room features and responsive layouts, and `npm run bench:room` for the throttled movement benchmark. These checks require Edge.

The [web study room](https://priyanshubishtme.github.io/orbit/room.html) runs on phones and modest computers without booting Linux. Choose **Try the study room** on the homepage. Tap the floor or use arrow keys to move, then tap the timer to set a goal and duration. The red phone opens Partner. Rooms and Character open the same shop with eleven isometric rooms, six pixel characters, a cat and desk or plant options. Pin up to six reminders, stickers or local images including GIFs (400 KB each). Tap a decoration to remove it. Completed sessions earn one coin and five XP per minute. Stats shows daily and weekly bars, a rolling year of activity and up to 365 saved sessions. Its private two-person panel uses the same manual WebRTC invite exchange as the desktop, with text, optional microphone and optional focus-score sharing. The room state is stored under `orbit-room-web-v1` in that browser. It does not sync with the desktop profile or another device. Completed timer sessions count toward the charts; paused or reset sessions do not. Direct peer connections may fail across restrictive networks.
### Study circles

Open **Study circle**, choose a nickname and create a four-seat or eight-seat circle. Send its 12-character code privately to up to seven friends. They enter it and choose **Join circle**. Keep the host tab open. Each person sees the others’ character, room, focus status and completed minutes for their local day. The host can start a 15, 25 or 50 minute race. The first person whose reported total increases by at least the target wins. A session already running can count when it completes. Scores use local device clocks and are for friendly competition.

Use **Call** for one-to-one audio. The recipient must answer. Mute pauses transmission. Hang up or leave to release the microphone. Closing a panel keeps the call active. Reports mute the reported participant locally and send the reason to the host, who can remove that session. For a misbehaving host, leave. There is no central moderation service or permanent identity ban. Anyone with a code can join if space remains. Only share it with trusted friends.

### Solo tools

**Board** holds up to 24 movable pins including goals, stickers and images up to 1.5 MB each in local IndexedDB. Select a pin to edit, resize or remove it. Clearing browser data removes the board. In **Quests**, pick exam prep, web development or data analysis. Each path has four timed stages. Completing a stage timer advances the path and awards five extra coins. Orbit does not assess the work itself.

Run `npm run verify:web-room` for the local room tests and `npm run verify:circle` for a network test using the public PeerJS signaling service and simulated microphones in Edge.

See the [installation guide](INSTALL.md) for prerequisites, resource choices, updates and backup. The [architecture guide](ARCHITECTURE.md) explains the desktop, Linux guests, storage and assistant.
The [compatibility guide](COMPATIBILITY.md) lists tested applications, unverified packages and formats that the Linux Store cannot run.

A personal study desktop with two Linux runtimes, 90 original programming lessons, 12 data science labs, 10 web projects, 12 public CodeCrafters projects and a local workspace. Start with Academy and Terminal. Both runtimes use a real Alpine kernel and a student shell.

| Runtime | Guest RAM | Storage | Networking |
| --- | --- | --- | --- |
| Browser (v86, x86) | 192, 256 (default), 384 or 512 MiB | IndexedDB home | Loopback |
| Local server (QEMU, x86-64) | 512, 1024 (default), 1536, 2048 or 4096 MiB | IndexedDB home plus optional disk | Loopback, optional outbound access |

The host needs additional memory for the browser, emulator and operating system. Start with defaults and use one Orbit tab. A browser tab cannot reserve physical SSD space.

**For graphical Linux apps and local AI** use the local server. See [Windows startup, Linux apps, assistant and recovery](RUNBOOK.md) for step-by-step instructions.

## Quick start on Windows

The [download page](https://priyanshubishtme.github.io/orbit/setup.html) offers the online Windows EXE, a separate desktop MSIX bundle and the source kit. The desktop bundle is unsigned and uses a development identity. See [Windows packaging](WINDOWS-PACKAGING.md) for build and publication details.

1. If you have the shortcut, open **Orbit** from Start. Choose **Tour** in the top bar. Press **Alt+O** to talk to Nora. Click the Linux status for a live resource monitor.
2. On a new x64 PC, install [Node.js 24+](https://nodejs.org/), [Python 3.11+](https://www.python.org/downloads/windows/) with `python` on PATH and [7-Zip](https://www.7-zip.org/) or QEMU. Windows needs the WebView2 Evergreen Runtime, Windows tar and the .NET Framework 4.x compiler. Edge is used for test automation.
3. Double-click [Install Orbit.cmd](Install%20Orbit.cmd) in this checkout. Allow time for downloads. If QEMU is missing, setup checks the pinned Windows archive and extracts QEMU locally with 7-Zip. The program runs from this folder. Leave it in place.
4. For open-ended AI answers, choose **Nora → Local AI · scheduled study → Install local AI**, run `npm run model` once or run `& ".\Install Orbit.cmd" --model` in PowerShell. Direct commands work without the roughly 491 MB model. No hosted AI key is needed. Use [Windows startup](RUNBOOK.md#windows-startup) if you want scheduled questions to run when Orbit is closed. This requires an awake, signed-in computer.

## Choose a setup

- **Try the interface.** The [preview](https://priyanshubishtme.github.io/orbit/preview.html#preview) runs in memory. Try My day, a sample lesson, Settings, Notes, Focus, the Nora introduction and Study room → Walk in 3D. Refresh to start over. It never boots a guest, downloads a model or accesses your installed workspace.
- **Use the overview.** Select the Orbit logo or press Alt+Shift+M for study time, tasks, a lesson with Notes, app shortcuts, Linux status and reduced effects.
- **Use the study room.** Open Study room from the dock or My day. Change the scene, move desk items with the pointer or arrow keys, and explore the simple 3D room with its controls or W/A/S/D keys. Add today’s tasks, keep up to eight vision-board notes and start the shared Orbit Focus timer. Your room and activity stay in your local profile. Time is an estimate of activity inside Orbit.
- **Study with a partner.** In Study room, open Study with a partner. One person creates an invite and sends the code privately. The other joins with that code and sends the reply back. The first person pastes the reply to connect. Messages and optional voice travel directly between the two browsers. Each participant chooses whether to turn on their own microphone, and disconnect stops it. The session ID is temporary and does not verify identity. Codes can reveal network addresses; Google STUN receives network information, and restrictive networks can prevent connections. Messages are unmoderated and disappear on disconnect. Local tests sent real microphone packets from Edge and Windows WebView2; WebView2 permission was granted by the test harness. Audible quality, the real permission prompt and cross-network calls have not been verified. There are no accounts, room directory or shared activity tracking.
- **Share a focus score.** In the connected partner panel, choose Share focus minutes to send a snapshot of today's tracked minutes. The private board sorts the two shared scores and marks a 15-minute milestone. Stop sharing removes the score from the partner's board. Scores are self-reported, stay in the session and clear on disconnect.
- **Test microphone routing.** `npm run verify:microphone` uses the real default microphone between two local test contexts and saves no recording. `node room-microphone-test.mjs --stun` also uses the production STUN server. Both tests grant microphone permission automatically and report only local connectivity. Test across two independent networks with the partner instructions above.
- **Learn with music.** Install Keys from Store. Pick an original song-line exercise or import audio and enter your own practice text. Player can keep imported files offline and export them separately.
- **Try the Android companion.** Store → Android detects SDK tools and can open an existing virtual phone in a separate emulator window. Install Android Studio and create a device first. This flow has not been verified with a real virtual phone on this PC.
- **Use another AI provider.** Open Nora → Optional AI provider, supply a compatible endpoint and model, then confirm the question before sending it. Keys stay in the current window. Providers can charge for use.
- **Install the desktop.** Extract the ZIP and keep the whole folder. Run `Install Orbit.cmd` on 64-bit Windows. A first build needs internet and developer tools. Allow about 5 GB free plus any virtual drive. Start with 8 GB of host RAM, or 16 GB for larger guests and multiple active websites. The ZIP follows main and contains source and setup scripts. It is unsigned.
- **Use fewer resources.** Choose a 512 MiB server guest for shell and Python. For the graphical store choose 1024 MiB or more. Settings → Sound & keys → Reduce effects and Linux refresh rate disables expensive effects and slows idle graphical refresh. It defaults on with a small guest or modest reported CPU or memory. It does not change guest RAM. The model and WebView2 use additional host memory.
- **Save a page.** In the Windows Browser choose Read later. Close the tab to free memory, then use Home to open the saved page or mark it read. The entry includes the title and link. Only a YouTube video ID is retained from the query string. A page that requires other parameters may reopen at its base address.
- **Study.** Set a task in Me. Pick 15, 25 or 50 minutes in Study room or on the desktop. Focus closes current Browser tabs, so save page work first. On the updated Windows desktop, add exact HTTPS hosts under Me → Websites for Focus before starting if you want to reopen them during the session. Redirects to unlisted hosts are blocked. Embedded content and apps outside Orbit are not controlled. The browser edition continues to close Browser during Focus.
- **Use another Linux app.** Open Display → Apps, pick a resolution, then start an app. Use **Import packages** for a signed Alpine x86-64 `.apk` up to 4 MiB or a text list of repository package names. See [Linux desktop programs](RUNBOOK.md#linux-desktop-programs).
- **Update a checkout.** Back up Home, save work, close Orbit and stop the prior local service. Update the same folder, then rerun `Install Orbit.cmd` and launch from Start. These changes include server, guest and client updates.

## Website development

Run `npm ci`, `npm run build:site` and `npm run site:preview`. Open [the download guide](http://127.0.0.1:4181/). The local server also serves `/download/` after a full build. For the public build see [publishing](RUNBOOK.md#publishing-the-download-page). No database connection is needed for normal setup or local study.

On Windows x64, commit all changes and run `npm run package:windows` to build the site and an unsigned `dist/download/Orbit-Windows-Source.zip` from that commit. The kit contains the source, a prebuilt Windows host and WebView2 runtime libraries and notices, but no generated guest images or model weights. The host still needs setup and its checkout folder; see `INSTALL.md` inside the kit. A plain `build:site` clears the output directory, so package again before publishing a kit.

## Windows desktop

Open **Orbit** from the Windows desktop or Start menu. The Windows executable hosts Orbit and gives each web tab a top-level WebView2 browser. Open Browser → YouTube to use the full site. Try **Ask Orbit** to put Assistant next to the page. The web edition is still available for devices without the Windows app.

For manual setup, install the prerequisites above. Run these commands in the checkout.

```sh
npm ci
python native/qemu.py
npm run build
npm run build:server
npm run model
npm run desktop:install
npm run desktop
```

The model is optional for direct controls. Local answers and **Plan with local AI** require it. The installer builds `cache/desktop/Orbit.exe` and adds per-user shortcuts. Keep the workspace and cache in place. The app uses the existing server at 127.0.0.1:4180, starts the registered Orbit task if necessary or starts a local server for this session. For scheduled jobs after exiting the app, configure [Windows startup](RUNBOOK.md#windows-startup).

**Moving an existing workspace** uses Settings → Save now → Export in the original browser. Close its Orbit tab before launching the Windows app, then use Settings → Restore there. Restore replaces that profile’s workspace. The two clients have separate storage. Website sign-ins stay in the respective browser profiles. Drive files and scheduled jobs remain on the local server.

See the [desktop controls and limits](RUNBOOK.md#windows-browser-and-controls) for commands, data locations, troubleshooting and updates.

## Your first study session

1. Open **Orbit** from Start. Wait for **Linux online**. Choose Nora, the little robot at the bottom right, or press **Alt+O**.
2. Choose **Set my goals**. Add a nickname, current project, goal, path and daily target. Review tracking before you save.
3. Choose **Study now** to add the next lesson to My day and open Academy beside Notes. Edit and save the lesson file. Passing its Linux checks advances the plan. Open **My day** to change paths, pair a YouTube lecture with Notes, try a CodeCrafters project or get a practice prompt for Codex.
4. In the web and front-end paths, expand **Build a responsive portfolio**. Save `portfolio.html`, compare phone and laptop previews, and run the checks. **Editor → Add as app** puts your page in Launcher.
5. In **Store → Add app**, pin a website or a saved Linux file. **Store → Linux packages** installs applications from Alpine on a networked server guest. See [app installation and activity](RUNBOOK.md#your-apps-and-study-time).

## Open a configured workspace

On Windows with the Orbit sign-in task registered, double-click **Start Orbit.cmd** or open [Orbit on this computer](http://127.0.0.1:4180/). The command file launches the desktop executable when built. Otherwise it checks the local service and opens the web edition. A new computer needs the builds and setup below first. The active Linux session belongs to one tab. Use the same browser profile and address to return to your files.

For a dedicated window in the web edition, use the browser’s install option on the Orbit page if offered. The app uses the same local service as the page. The web app manifest provides shortcuts for Academy, My day, Browser and Terminal on supported systems. No files are uploaded during installation.

- **Store** offers nine optional desktop apps. Try Documents, Flashcards, DataLab, Board, Focus, Soundscape, Sketch, Calculator and Keys. Select Installed to manage them. Linux packages opens the guest catalog. Use System in Settings to choose Server, allow guest internet and reboot for package downloads.
- **Launcher** finds apps by name or by terms such as YouTube, tasks and Linux apps. After installation, search a Linux command such as nano to open it in XTerm. Custom programs can also be launched in X11.
- **Snap left** and **Snap right** arrange two windows. Click again to restore a window. Player and Academy have a **Split with Notes** action on screens at least 820 pixels wide.
- **Settings → System** shows the running kernel, memory, process count, load and mounted drive space. **Check RAM** reads the active kernel’s memory totals. The assigned value includes memory Linux reserves for itself.

## Browser setup

Use Node.js 24 or newer, npm and Python 3.11 or newer available as python. Run in the orbit repository root.

```sh
npm ci
npm run build
npm run preview
```

Open http://localhost:4173/ in a current desktop Chromium browser. Wait for **Linux online**. In Terminal try the following.

```sh
uname -a
python3 -V
printf 'first file\n' > hello.txt
cat hello.txt
```

Open Files and select hello.txt. After editing, use Save or Ctrl+S. Files lists regular paths under home. Move accepts a new relative path. Use Terminal for empty directories and binary tools. Ctrl+K searches apps and lessons. Use the title bar to drag a window, double-click it to maximize, and drag its lower right corner to resize.

In Academy, expand the course reading, choose **Edit**, save the answer, then return to Academy and run the tests. Project stages show their data flow, test attempts, dependencies and a review solution after passing. The first 30 days take shell scripts. Python days use one function per module, with examples expressed as checks. Work through projects in order. Run python3 day40.py to try your shell after implementing its loop. Files from earlier steps are imported directly. The shell includes streaming pipelines and quoted pipes. Later stages cover RESP2 arrays, loopback TCP framing, editor undo, web responses and log processing. Use the Editor live preview to inspect HTML and inline CSS with scripts disabled. Alt+F6 cycles visible Orbit windows.

## Local Linux server

After the browser build, install QEMU with qemu-system-x86_64 on PATH or set QEMU to the executable path. On Windows the server also recognizes a local cache/qemu/qemu-system-x86_64.exe with matching firmware under cache/qemu/share. Run from the project root.

```sh
npm run build:server
npm run model
npm run server
```

The model step is optional for Linux. It downloads approximately 491 MB. If the Windows startup task is running, skip the manual server command. Open [Orbit server](http://127.0.0.1:4180/) using this exact host. A fresh profile starts at 1 GiB. Settings lets you switch runtime, RAM, home quota and drive. Choose **Save and reboot** to apply. One client at a time can use the VM. Closing the tab stops it. Keep this loopback service private and use only trusted workspaces.

- Open **Display** to use XTerm, XClock and XCalc offline. For additional Alpine packages enable Internet access under System and reboot. This lets guest programs reach the internet and local network. Store remembers package selections and reinstalls them on networked boots. Use **Install by name** or choose a search result. The Linux Update section checks and applies changes to the current session.
- Each nonzero drive size (256, 1024, 2048 or 4096 MiB) selects a different disk mounted at /mnt/drive. Zero disconnects it. Drive files live in cache/drives/home-SIZE.raw and are shared by profiles connecting to this server. Keep a private copy with the VM stopped before clearing cache. Reset and export exclude drives.
- A static preview and the server use different browser storage. Transfer a workspace with Settings export and restore. Restore disconnects the drive and disables guest internet.

## Choose a project

- **Academy → Project paths → Data science** offers 12 original Python labs. Start with a median prediction, handle missing data, split before preprocessing, evaluate alerts, fit a trend and finish with an error report. Edit a file, save, then choose **Check in Linux**. Passing unlocks one solution. **Me → About me → Data science** links the Python foundation to this path.
- **Web development** has ten small sites, each with ten days of hands-on practice. Mark your own review steps and run the separate structure check. The check inspects selected HTML elements, nesting and the absence of scripts. You judge layout and usability. Use **Editor → Live HTML preview** for phone and desktop widths.
- **DataLab** previews local CSVs, shows numeric summaries and charts a selected column. Close it to discard the preview. **Flashcards** schedules recall after one minute or progressively longer intervals from one to sixty days. **Documents** saves rich text and exports standalone HTML. **Notes** supports search, pinning, Markdown preview and download.
- Windows **Browser** supports Google, DuckDuckGo, Wikipedia and YouTube searches. Click a search provider on the start page or enter an HTTPS address. The last selection also applies to the address bar. Use **Full screen** or F11 and exit with Esc. DataCamp and Master.dev are external websites with their own access requirements.
- **Me → Trends** compares study and other active time. Select a day to see top sites and apps. Export the week as private JSON. **Sites** lets you count a hostname toward study time and set a daily limit. Tracking, limits and focus stay inside Orbit.

## Study workflow

- **Academy → CodeCrafters · 12 projects** opens a gallery of 418 public stages with Python starters. Choose Shell, Redis, HTTP Server, Git, SQLite, Grep, DNS, Kafka, Interpreter, BitTorrent, Tokenizer or Inference Engine. Switch projects with Browse all projects. On small screens use Lessons and projects or Project stages to open navigation. Edit the starter and save under projects/COURSE/main.py. The first stage has an Orbit Linux check. Follow later instructions in Terminal and track your own review progress. The original 90-day tested path remains independent. See [sources and licenses](NOTICES.md). Rebuild the catalog with Git and `npm run import:courses`.
- **Editor → Live HTML preview** shows unsaved changes. Start a page, try the width presets, then save as index.html. Use inline styles and data images. Scripts stay disabled. Use Replace all, Go to line, Tab, indentation and Wrap lines while editing.
- **Settings** groups appearance, keyboard, machine resources and storage. Click a preview to change the theme or wallpaper. Try Tide with Aurora, Rose with Sunrise, or the original Bloom, Lagoon and Ember artwork. On the private server, Local AI shows model availability, schedules and queued work.

- Open **Files** and use Import for multiple files or Import folder for a project. Review files first. Hidden paths, common key files and dependency folders are skipped, and existing files are protected. Only import trusted code. Open a .py or .sh file in Editor, save and run. Use Terminal for interactive programs.
- **Test modules** appears in Files for test*.py files. Select their folder to run Python unittest discovery from there. Use a test file alongside the module it imports. The guest has the Python standard library. Saved-file runs time out after 20 seconds. Automated guest tests allow 45 seconds. Output is capped.
- **Me** shows local foreground time, study categories, daily limits, tasks, seven days of activity and a text portfolio export. Choose study tools before starting a focus session. Player can be enabled for local lectures. Focus blocks Orbit link launches and the networked terminal. It cannot enforce restrictions in other tabs or stop previously started Linux processes.
- In **Me**, choose **Carry unfinished tasks** to copy incomplete tasks from earlier days into today. Completed tasks stay in history, and previously carried tasks are not copied twice.
- **Web edition Browser** opens HTTPS pages in tabs, searches Academy and Wikipedia, saves favorites and sends video links to Player. Back and Forward follow addresses entered in Orbit. A site can forbid embedding, require authentication or navigate within its own frame. Use **Open in new tab** in those cases. A new tab uses your regular browser. Submitting a search term sends it to Wikipedia. Web and YouTube search buttons open the respective sites.
- **Player** accepts YouTube links, IDs and local media. Search the lesson playlist by title or author. Save video adds the link to Browser favorites and Player. A timestamp in the pasted link carries through to favorites and video notes. Local files support speed changes, skip controls and timestamp notes. Reselect the original file to resume it. Minimizing stops the YouTube frame and pauses local media. Some videos require YouTube itself.
- **Me** can display time by domain while a page or YouTube player is in front. Windows tracks the current top-level hostname. The web edition uses the submitted hostname. Counts exclude browsing elsewhere. Switch tracking off to suspend collection and daily limits, or clear history. The optional **Board** app shares today’s checklist. Older Board lists stay intact until you choose to bring them into today.
- **Assistant actions** work from typed instructions in the local edition. Try `Daily brief`, `Add task Read about pipes`, `My tasks`, `Complete task 1`, `Next lesson`, `Day 42`, `Note Read chapter 2`, `Open browser`, `Play Linux`, `Check RAM` or `Focus 25 min`. Check the button label before pressing Enter. Run action uses built-in commands. A video title without a playlist match opens YouTube search. In the desktop app, YouTube results and web links open inside Orbit. During Focus, only explicitly listed HTTPS hosts can open in the updated Windows Browser.
- **Assistant** is exclusive to the loopback server. For a free-form question, press Enter when Generate locally appears. Choose Save answer in Notes to keep the reply. It can run local AI questions and scheduled study prompts on the server while your tab is closed. It also searches lessons and personal notes locally, opens web searches, and prepares Gmail or WhatsApp drafts for review. On the local server a Wikipedia lookup sends the requested topic to Wikipedia through the server. These external actions require connectivity independent of the guest network setting. No API key is required.

## Saving and recovery

If Linux disconnects, open Terminal. Close competing Orbit sessions, check the service and choose Retry Linux. A retry reloads the last saved workspace. Commands and in-memory changes from the previous session are lost. Copy any unsaved text before retrying.

Files in /home/student persist in IndexedDB on this browser profile and origin. Changes are sampled every four seconds while the guest connection is free. The bridge transfers changed files in chunks. A storage meter appears in Settings. Use **Settings → Save now** before closing. New local profiles start with 16 MiB of synced Home, web profiles with 4 MiB. Returning profiles retain their settings. Choose 1, 4, 8 or 16 MiB. For larger storage, attach a virtual drive in System and use **Files → Archive**. Open the drive in Files to copy an item back. Archive copies files, it does not delete originals. Keep exercises small because serial transfers can time out. If over quota, remove large files in Terminal and save again. Unsaved edits, links, empty directories, /tmp, processes and package changes do not survive reboot. Preferences, installed apps and passed days use localStorage. Use one tab and the same host and port. A second tab on the same origin is blocked in browsers with Web Locks. Virtual drive backups and scheduled prompts are independent of browser Export.

Export makes a plaintext JSON backup including notes, activity records, tasks, preferences and home files. Treat it as private. Restore and Reset replace the current workspace and reboot. Only restore your own trusted backups. Run code you understand, since lesson tests run as the same Linux user as your files.

## Development and testing

After a full build, run `npm run verify:site` for the web demo, `npm run verify:focus` for responsive Focus, `npm run verify:model` for the installer, `npm run verify:nora` for CPU inference and scheduling, `npm run verify:gui` for X11 sessions and `npm run verify:imports` for an Alpine import. The native and package tests use the network. Install the Playwright browsers listed in [the publishing guide](RUNBOOK.md#publishing-the-download-page).

The first build downloads pinned Alpine packages, kernel and firmware. Checksums are in guest/downloads.sha256, guest/server.sha256 and guest/graphics.sha256. Subsequent builds use cache/. The build generates public/vm and bundles the site into dist. Serve the full dist privately at the origin root with WebAssembly MIME support. Publish only dist/download for the public guide. Keep the source and dev server private.

- Run `npm run verify:storage` and `npm run verify:labs` for isolated drive and project checks. Run `npm run verify:tools` and `npm run verify:studios` for the bundled apps. The verification harness uses isolated local servers. Run the heavier suites sequentially on slower PCs.
- After building, run `npm run verify:native` for the Windows host and live website tests. It builds an isolated test executable and uses a temporary server. Run `npm run verify:study` to test the guide, portfolio checks and custom apps in a separate guest. Run `npm run verify:desktop` for an isolated preview covering installability, the Store, split view, screen time, recovery, desktop apps, browsers and live web playback. Run `npm run verify:server` separately with both guest images built and the model installed. It exercises the assistant, Linux apps, Nano editing, installations, upgrades, files and course tests. These checks require network access and the browser engines described below. They use temporary browser profiles.
- Run npm run dev after the first build and open http://localhost:5173/. Run npm test for 90 negative and 90 positive guest checks. It starts its own loopback test server. This takes several minutes.
- Run npm run preview and then npm run smoke in another terminal for the production desktop test. Run node desktop-test.mjs for study tools and node settings-test.mjs against the preview to check window controls, memory options and file restoration. The suites launch fresh, disposable Edge profiles with Playwright. Set CHANNEL=chrome to use installed Chrome. Keep the default ports free. Run suites one at a time to avoid competing for CPU during boot.
- Run node server-test.mjs against the local server with the VM free and internet available for the Wikipedia check. It uses a disposable browser profile with the drive disconnected.
- With the server free, run node linux-test.mjs for all 90 server lessons and change-only sync. Run npm run gui for offline X11 and input. Run node library-test.mjs for all twelve imported projects and node workbench-test.mjs for the update, custom package and preview workflows. Run node packages-test.mjs for terminal installs and selection recovery. Networked checks download packages into disposable VMs.
- After npm run model, use node assistant-test.mjs for standalone inference, node local-test.mjs for the private desktop and node schedule-test.mjs for a closed-tab test against the running server. The latter creates and removes one temporary scheduled prompt. Run node drive-test.mjs for a synthetic disk test.
- Run node catalog-test.mjs and node appearance-test.mjs against preview to check every imported page, desktop shortcuts, the project gallery, all eight wallpapers and all four themes. Run node browser-test.mjs against the preview with Playwright Chromium, Firefox and WebKit installed for cross-engine UI tests. Run python guest/inventory.py after both builds to regenerate the [base guest inventory](GUEST-PACKAGES.md).
- Rebuild both images after editing shared guest files. No browser test uses your own browser profile.

## Limits and licenses

Both guests have a real terminal. The server includes three offline X11 apps and can launch compatible Alpine programs. Arbitrary native GUI installers, Windows applications and GPU workloads are unsupported. The browser guest is 32-bit only. Desktop apps run in the host browser. The server uses [QEMU](https://www.qemu.org/).

[v86](https://github.com/copy/v86) uses the [BSD two-clause license](https://github.com/copy/v86/blob/master/LICENSE). Its notice is copied into dist/vm/v86-license.txt. The Alpine guest, Linux kernel, BusyBox, Python, SeaBIOS and VGA BIOS have their own licenses. Upstream sources include [Alpine aports](https://gitlab.alpinelinux.org/alpine/aports), [Linux](https://kernel.org/) and [v86 firmware](https://github.com/copy/v86/tree/3d290f2/bios). Generated images are excluded from Git. Review corresponding source and notice obligations before redistributing builds.

See [NOTICES.md](NOTICES.md), DECISIONS.md, REPORT.md and TODO.md for project scope, testing and known limits.

## Code reuse

The [MIT license](LICENSE) applies to original source code contributed by Priyanshu Bisht and participating collaborators who authorized this license. This grant excludes third-party code, artwork, media, fonts, model weights, datasets, personal documents and branding. Existing notices and attribution requirements remain in effect.
