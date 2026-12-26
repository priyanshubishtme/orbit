# Orbit delivery checklist

## Web circle release gates

- Complete the [two-network test](CIRCLE-TESTING.md) with physical devices on independent internet connections and verify audible speech in both directions. Repeat under restrictive NAT and after a network switch.
- Run sustained load across multiple machines with owned signaling and relay infrastructure. Cover simultaneous calls, connection churn, backpressure and longer sessions. See [measured limits](REPORT.md) before increasing room size.

## Implemented

- [x] Send changed files and deletions, restore large files through resumable chunks, guard concurrent tabs and show home storage usage.
- [x] Add independent disk check, backup and restore commands and test interrupted first allocation with disposable images.
- [x] Bundle XCalc, XClock and XTerm offline and add Alpine search, install, launch, removal and package updates. Add curl and SQLite, and remember Linux package selections across networked boots.
- [x] Provide CPU-only local model inference and recurring prompts with a Windows sign-in task. Keep credentials and model weights outside Git.
- [x] Expand shell quoting and pipelines, RESP2 command parsing, framed TCP calls, editor undo and HTML previews. Add project experiments, stages and grading inputs.
- [x] Exercise keyboard navigation, secondary-tab protection, multiple browser engines, VP8 playback, low-RAM reboot and boot timing. Generate a pinned base guest license inventory.
- [x] Import 418 public CodeCrafters stage descriptions with source pins, notices, Python starters and first-stage checks.
- [x] Restore original desktop icons and wallpapers, add visual preferences and fit Academy navigation to narrow windows.
- [x] Add in-window browsing, study search, shared video favorites, timestamped notes, live YouTube checks, split-screen study and desktop app management.
- [x] Connect Assistant, Board and My day. Add an activity brief, domain timers, Linux memory reporting and privacy tests.
- [x] Launch Alpine commands from the launcher, save from Nano in XTerm and verify the file in Editor.
- [x] Add a Windows launch command, web app shortcuts, server disconnect recovery and clean shutdown of the sign-in task.
- [x] Install a Windows host, route HTTPS sites, user-requested popups and YouTube inside Orbit, and connect local browser and app controls.
- [x] Add Nora, goal setup, shared lesson paths, a responsive portfolio exercise, selected study sites and custom website and Linux file shortcuts.

- [x] Add a replayable walkthrough, Windows setup script, searchable offline package index and measured RAM and storage options.
- [x] Build a new browser start page, Windows full screen, Nora artwork, a graphical file manager, editor, writing tools and seven-day activity review.
- [x] Add 12 data science labs, a 100-day web practice plan, Documents, Flashcards and DataLab.

- [x] Publish a standalone download and developer page with an in-memory settings demo and validated Neon release metadata.
- [x] Run two or three X11 sessions with selectable resolutions, fit controls and mouse dragging.
- [x] Import a signed Alpine package through the GUI and install or export a list of repository packages.
- [x] Install Nora from the desktop, cancel downloads, stream replies, ask follow-ups, clear chat and control Linux sessions.
- [x] Save individual study pages in the Windows browser, mark them read and remove them.
- [x] Add a responsive focus timer with task completion, quick study actions and reduced effects on smaller configurations.
- [x] Remove retired OS tooling on an isolated Typo beta branch. [PR #1](https://github.com/priyanshubishtme/typo/pull/1) is separate from the game release.

## Scope and release gates

- Expand the simple walkable 3D room into a richer room editor with more furniture and scenes. The opt-in two-person voice feature passed local real-microphone packet tests in Edge and Windows WebView2; the real permission prompt, audible quality and cross-network calls remain untested. A private, self-reported two-person focus board is available. A public leaderboard is not implemented. Any hosted rooms need privacy, abuse prevention and explicit participation controls.

- The experimental online Windows installer provisions private runtimes and downloads the remaining dependencies. The published beta and isolated install/update tests are documented in [REPORT.md](REPORT.md). Verify a clean-PC install, real WebView2 provisioning and shortcut creation before promoting it to the primary stable download.
- An experimental online installer bundles pinned Node, Python, 7-Zip and 7-Zip source, then downloads QEMU, guest packages, npm dependencies and WebView2 if needed. Fresh and seeded isolated installs, an update with sentinel data, invalid-payload rejection and unmanaged-folder protection have passed on this PC. Test failure recovery, actual Windows shortcuts, WebView2 installation on a clean Windows machine and update migration from an older installed release before making it the primary download. Review distribution notices and sign the installer.
- The experimental installer includes a private runtime and retains an update backup. Validate recovery from interruption during the final folder swap on a clean Windows machine.
- Source-kit setup provisions a missing WebView2 runtime through Microsoft's signed online bootstrapper. Verify a real missing-runtime installation and subsequent Orbit updates on clean Windows; the test suite currently simulates those cases.
- Source-kit setup and a repeat build passed in a temporary folder with preloaded dependencies and guest packages; personal and drive sentinel files survived. Test actual updates from an older release, missing prerequisites and a clean machine before claiming full installation coverage.

- Test the partner connection across independent internet providers, NAT types and real user devices. Local automated testing uses two browser contexts on one machine without a STUN server. Some networks need a relay, which is not implemented. Partner codes require a separate way to communicate and may contain network addresses. Manual pairing has no group chat. Web study circles offer temporary group chat, guest reporting and host removal. They have no account-based identity, independent moderation or public directory. Load test concurrent circles on separate devices before expanding capacity.
- Add safeguards and an authenticated service before offering public or discoverable rooms or persistent messages. Focus and website activity are local estimates and do not measure operating-system-wide time or activity inside inaccessible third-party frames.
- Focus website allowlisting covers top-level navigation and popups in the updated Windows Browser. Embedded frames, other applications and operating-system-wide browsing are outside this restriction. Browser mode still blocks Browser during Focus. Website study categories and daily limits remain separate from the Focus list.

- Publish and link the Google Form. A form creation script exists in `download/feedback.gs`, but a signed-in Google account was unavailable to publish it. The site offers a public GitHub issue draft with an explicit review step.
- Test the Android companion with a real Android SDK, virtual device, signed APK and file transfer. This PC reported that the SDK tools were absent. The emulator runs in a separate window and needs its own storage and resources.
- Test low-resource behavior on physical low-end PCs. The browser CPU-throttling and small-guest measurements do not establish a hardware minimum.
- Monitor the intermittent video test demuxer error. One generated VP8 sample failed under concurrent load. The isolated desktop suite subsequently passed playback, though the cause of the earlier failure was not established.

- Windows shortcuts require an x64 checkout with local dependencies. There is no signed standalone installer or macOS or Linux desktop package. Some sign-ins, redirects, protected media and external protocols remain provider-dependent.
- Investigate the intermittent pre-control QEMU exit under load. Diskless startup retries are bounded. Persistent-disk sessions may need manual recovery.
- Native website time estimates activity. Media controls target top-level players. The guide cannot distinguish study from distraction within the same domain.
- In the web edition, embedding depends on each site and video owner. External tabs handle restricted pages, sign-ins and broader searches. Orbit cannot inspect navigation inside third-party frames. Domain totals estimate foreground time on addresses submitted through Orbit.
- The web app still depends on the chosen origin. A browser installation does not bundle the local service or keep a Linux session alive after closing the tab.

- A server with power, an active login and a running process is required for continuous local work. A personal laptop cannot compute during sleep or shutdown.
- Desktop restrictions apply inside Orbit. External tracking, OS-wide blocking and automatic Gmail or WhatsApp delivery have no implementation. Drafts require manual sending.
- X11 supports lightweight applications with software rendering. File imports are limited to signed Alpine packages up to 4 MiB and last for the current boot. Additional Alpine packages may require unsupported services or hardware. Internet access is needed to reinstall selections.
- Interrupted transfers can resume within the running VM. New VMs start at the last committed browser snapshot. Disk checks cover headers and allocation, without filesystem repair.
- The original path and imported MIT library have separate progress. The Redis and RPC labs cover teaching subsets. Full Redis compatibility, HTTP/2 and protobuf are outside these lessons. The twelve imported projects have local first-stage checks. Later stages use manual review. Private account materials and hosted graders are absent.
- Before distributing VM images, collect corresponding source and remaining firmware notices. See [NOTICES.md](NOTICES.md). The source release contains no generated VM images or model weights.
