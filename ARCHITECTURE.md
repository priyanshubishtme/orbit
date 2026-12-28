# Orbit architecture

Orbit is a Windows study desktop with an optional browser edition. Its public download site is static and contains a limited in-memory demonstration. The source is in the [Orbit repository](https://github.com/priyanshubishtme/orbit).

## Components

```mermaid
flowchart LR
    Setup["Windows setup app<br/>MSIX or source kit"] --> Host["Orbit desktop<br/>WebView2"]
    Host --> UI["Study apps<br/>Academy, Notes, Focus"]
    Host --> Service["Local Node service"]
    Service --> Guest["Alpine Linux<br/>QEMU and X11"]
    UI --> Storage["Local profile<br/>IndexedDB and optional drive"]
    Service --> Nora["Local Nora model<br/>optional download"]
```

| Component | Implementation | Responsibility |
| --- | --- | --- |
| Windows host | C#, Windows Forms and WebView2 | Hosts the desktop and separate website tabs, manages windows and downloads, and exposes selected native actions to the local workspace. |
| Desktop | JavaScript, CSS, Vite and Lucide | Provides windows, the launcher, Academy, Notes, focus tracking and other study apps. |
| Local service | Node.js and WebSocket | Serves the local build on loopback and connects the desktop to an isolated QEMU Linux process. |
| Server guest | QEMU, Alpine Linux, Python and X11 | Runs real x86-64 Linux programs and tests. X11 renders graphical Linux apps into the desktop. |
| Browser guest | v86 and Alpine Linux | Runs a separate 32-bit Linux guest inside the browser. Its capabilities and memory choices differ from server mode. |
| Assistant | node-llama-cpp and Qwen models | Runs CPU inference on the local server. A separate optional provider panel sends only an explicitly submitted question to the chosen endpoint. |
| Android companion | Android SDK Emulator and adb | Detects local SDK tools and launches an existing virtual device in a separate window. File transfer and APK installation use a native file picker and confirmation. |
| Download page | Vite and GitHub Pages | Publishes setup instructions, the online EXE and desktop bundle links and a limited preview with the local WebGL room renderer. Release metadata is read from Neon during publication, not from visitors. |
| Web study room | JavaScript, CSS and WebRTC | Provides a phone-friendly focus room, progress charts and private circles or manual pairing without a Linux boot. Data stays in that browser's local storage. |

## Data and resources

The desktop preserves existing `vira` and `vira-home` browser storage keys for returning users. Settings, progress and note data are stored in the local profile. Linux home files sync to IndexedDB. An optional virtual drive is independent of the home snapshot. Player recordings use a separate IndexedDB store and need separate exports. Android virtual devices have their own files. Website accounts and downloads belong to the browser profile and each provider.

Guest RAM is a limit for Linux, not the total memory used by Orbit. Windows, QEMU, WebView2, website tabs and a model consume extra host memory. The low-effects setting reduces animation and graphical refresh. Hidden website tabs use a lower WebView2 memory target. Read [INSTALL.md](INSTALL.md) for starting configurations and [REPORT.md](REPORT.md) for actual measurements.

The local server binds to loopback and accepts the workspace origin for control requests. The guest can reach the internet and local network when guest networking is enabled. Only install trusted packages. Native Android actions accept emulator targets rather than arbitrary shell commands. Model weights, credentials, generated VM assets and personal data stay out of Git.

## Follow an action

When you run a command in Terminal, the desktop sends input to the local Node service. The service connects it to the QEMU guest over its control channel; Linux executes it and returns the real output. The guest is a separate environment from Windows, so a Windows installer or an Android APK is not an Alpine package.

For a graphical app, choose **Server** with at least 1 GiB in Settings, allow guest networking when required, and reboot. Search for a trusted package in **Store → Linux packages**, install it and choose **Open in X11**. The guest renders its display into Orbit. XCalc, XClock, XTerm and the tested packages in [COMPATIBILITY.md](COMPATIBILITY.md) are starting points; package availability alone does not guarantee compatibility.

Home changes sync to the profile, while an attached virtual disk and Player recordings have separate lifecycles. Before moving or resetting Orbit, export the workspace from Settings and back up any virtual disk, recordings and Android device separately. Consult [RUNBOOK.md](RUNBOOK.md) for the backup procedure.

## Setup boundaries

The Windows source kit includes an unsigned host executable but still needs Node, Python, WebView2 and QEMU or 7-Zip. `Install Orbit.cmd` checks the prerequisites, builds the guests and app, and creates shortcuts. The experimental online installer bundles Node, Python and 7-Zip and downloads the remaining dependencies. It stages updates and retains the previous installation as a backup. A clean-PC install and missing WebView2 provisioning still need verification. The public web preview has its own temporary state; it does not start the service, guest or model and does not access an installed profile.

## Development and checks

Run `npm ci` and `npm run build` for the browser build. `npm run desktop:build` builds the Windows host. `npm run verify:site`, `npm run verify:desktop`, `npm run verify:linux`, `npm run verify:provider` and `npm run verify:media` cover different paths. The local test harness uses isolated ports and disposable workspace directories. The 90-day Linux test checks both an incorrect and a reference answer. Some imported public project stages use manual review. See [RUNBOOK.md](RUNBOOK.md), [NOTICES.md](NOTICES.md), [TODO.md](TODO.md) and [REPORT.md](REPORT.md) for operating details, licenses, remaining work and test results.

## Web study circles

Circle calls use a separate media connection per pair. On decline or hang-up, an end signal with the media connection ID travels over the existing data link. The host forwards guest-to-guest signals and supplies the sender identity from the link. Matching both sender and call ID prevents stale events from stopping another call. Local teardown stops microphone tracks before closing media. A failed connection stops capture, while a disconnected media transport gets a ten-second recovery window. Unanswered calls expire after 30 seconds.

**Check audio** reads current WebRTC statistics locally on demand. Only aggregate packet counts, jitter and candidate types are displayed. The diagnostics do not save audio or transmit statistics to a monitoring service.

The host batches roster changes over 100 ms. The web room caches the static canvas layer and composites the character on movement. A daily totals index supports the leaderboard. Stats renders the calendar and history on demand. The vision board stores pins in IndexedDB. The landing page loads the shared scene renderer as its preview approaches the viewport.

The static room page loads the PeerJS client only when creating or joining a circle. PeerJS Cloud handles signaling. Direct WebRTC connections can reveal network addresses. A host browser relays chat and validated presence snapshots to up to seven other browsers. Audio uses a separate direct peer call. The host never needs to forward a group audio mix. If signaling or the host disappears, participants must reconnect. No managed relay or uptime guarantee is included.

The circle module bounds the visible message log to 60 entries and drops a link exceeding 20 messages per three-second window. It skips sends when the transport buffer is backed up. Each participant publishes a profile only when it changes. Thumbnail canvases are reused until the room or avatar changes. Activity, tasks, pin contents, image files and private goals stay local. Only the nickname, session ID, character, room, current focus flag, daily minute total, race state, chat and explicit reports are exchanged as application data.

The limits apply per circle. The client cannot enforce verified identities, accurate scores or protection against a malicious host. A service-wide deployment would need capacity testing, independent moderation and managed signaling and relays.

## Windows desktop bundle

The MSIX includes the desktop host, Node, QEMU, Linux images and built web assets. The packaged host selects a local port and owns its server process. User data is stored in the Orbit local application data folder. The online installer instead builds into a writable per-user installation. See [Windows packaging](WINDOWS-PACKAGING.md).
