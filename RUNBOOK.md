# Orbit operations

## Windows browser and controls

The Windows shortcut opens a separate app with a private workspace profile. Browser opens standard HTTPS sites directly. It routes user-initiated popup links to additional Orbit tabs. Player’s **Watch in Browser** opens the full YouTube page. Paste a YouTube URL in Browser to go directly to that video. Ctrl+L focuses the address bar, Ctrl+T adds a tab and Ctrl+W closes one. Bookmark saves the active address. Open Favorites to return to saved sites.

Use F11 to expand Browser and Esc to leave full screen. The desktop edition opens search result pages inside Orbit.

Click Nora, press **Alt+O**, use **Ask Orbit** in Browser or open Assistant from the dock. Type a command and press Enter when **Run action** appears. You can also describe a goal and click **Plan with local AI**. Orbit offers a single proposed operation to review. Run it or dismiss it. Language models can make mistakes. The available actions are limited to Orbit websites, tabs, playback, tasks, windows and local tools. Commands do not grant control over other Windows programs.

| Goal | Examples to type |
| --- | --- |
| Learn | `My goals`, `Study now`, `Study time`, `Next lesson`, `Add app` |
| Browse | `Open YouTube`, `Search YouTube for Linux basics`, `Open docs.python.org in new tab` |
| Navigate | `List tabs`, `Switch to tab 2`, `Go back`, `Go forward`, `Bookmark this page` |
| Read | `Find on page JavaScript`, `Next match`, `Close find`, `Scroll down` |
| Control playback | `Pause video`, `Resume video`, `Mute tab`, `Unmute tab` |
| Work with apps | `List apps`, `Open Settings`, `Maximize Browser`, `Restore Browser`, `Split Browser with Notes` |

The model receives the text you type for planning. It chooses from a fixed vocabulary. Website text, page titles and generated replies never run as commands. A search sends the query to the selected provider. Sign in yourself where a site permits it. Orbit cannot guarantee sites requiring a particular browser, a cross-window authentication flow, DRM, a native protocol or unavailable hardware. Pause stops top-level media. Resume favors the largest video with a source. A site can still require clicking Play. Browser allows up to 24 tabs. Starting focus closes Browser, including a minimized session. Save web forms first.

Workspace storage lives in `%LOCALAPPDATA%\Orbit\Workspace`. Browser cookies, cache and site logins are separate under `%LOCALAPPDATA%\Orbit\Sites`. The Orbit backup and Reset controls exclude website profile data. The operating system account and local files must be trusted. Close competing web sessions if Linux cannot connect. Use Terminal → Retry Linux after checking the local service. Only one VM connection is available.

For an update, close Orbit, update the source and run `npm ci` and `npm run desktop:install`. Rebuild changed guest images separately as described below. To remove shortcuts, delete the Orbit links from the Start menu and desktop. The executable depends on this checkout, Node, the local guest assets and the WebView2 Runtime. Moving the executable alone is unsupported.

## Your apps and study time

- **Store → Add app** lets you pin up to 32 personal apps. Give a site a distinct name and enter a public HTTPS address. Launcher and `Open <name>` in Nora send it to Browser. Set per-site limits in Me → Sites. They depend on local tracking. URLs are stored with your workspace, so avoid private links and access tokens.
- **Editor → Add as app** opens the same picker with your saved file selected. Python and shell programs open in a window with **View source** and **Run in Linux**. Only run trusted code. Programs can edit your Linux files. Use Terminal for keyboard input. The app runner allows 20 seconds and displays up to 4,000 output bytes. HTML opens in a sandbox with inline CSS, no scripting and no external assets. Save your changes and select Refresh page.
- Remove a shortcut in **Store → My apps**. If you rename its Linux file, remove the shortcut and add the new file. Shortcuts and goals are included in workspace backups.
- **My day** counts active foreground time in Orbit. Select Study or Other for an app. To count specific study sites, leave Browser in Other and select **Count as study** under Website activity. Every page on the chosen hostname counts. This is a time estimate and cannot measure attention or distinguish educational videos automatically. Website time from earlier versions may lack Browser-specific measurements.
- **Pause tracking** stops time collection and time limits. **Clear activity history** removes usage, site counters and study-site selections. Notes, goals and tasks stay. **Remove plan** leaves your name and lesson history. Save web work before starting focus, which closes all Orbit Browser tabs.
- Paths use passed lesson IDs. Switching paths keeps previous work. The portfolio check reads the saved HTML inside Linux. It checks markup and a CSS pattern. Test responsiveness with the phone preview. CodeCrafters checks are separate and Codex practice is a prompt you can use yourself. Orbit never sends your project to Codex.

## Linux desktop programs

Use [the local server](http://127.0.0.1:4180/). Select Server with 1024 MiB or more. The browser-only preview has no X display.

1. Choose Server and at least 1024 MiB in Settings → System. Save and reboot after changes. Wait for Linux online. Open Display and choose XTerm, XClock or XCalc. All three ship in the server image. Rebuild older installations with npm run build:server while the VM is stopped.
2. Click inside the display to focus. Try `touch from-xterm` and open Files to see the result. Shift+Tab leaves the canvas. Click **Apps** to leave it running, choose a size and open another program. End session stops one app. Closing Display stops all its sessions. Save first.
3. For more programs enable Internet access under System and choose Save and reboot. This allows guest access to the internet and your LAN. Use trusted projects only.
4. In Display search for xeyes, select Install and choose Open in X11. For terminal tools type an exact name such as tree, choose Install by name and run it from Terminal. Offline search shows up to 40 matches. Refresh the index with `npm run catalog` and restart the server. The signed package manager resolves current versions in Linux. Custom packages expose up to 60 commands in /usr/bin. Choose Run in XTerm for interactive text programs. Libraries may have no command.
5. Close the app before uninstalling. Selected packages download again on networked boots. Forget removes a failed selection. A package may need additional services, memory, hardware or configuration. Use Settings → Linux Update to check the repositories and upgrade tracked packages in the current guest. A reboot returns to the pinned image. The kernel and manually bundled files require a new build.

For a complete editing check, install nano from Store → Linux packages. Search nano in Launcher and choose XTerm. Click the canvas to type or paste up to 256 printable ASCII characters into Text for Linux and click Type text. Use Ctrl+O to save, enter a filename such as notes.txt and press Enter. Ctrl+X exits Nano. Confirm the file in Files. The command buttons send keys to the guest. Type text does not append Enter.

The display runs Xvfb inside Linux with TCP listening disabled. Compressed screen frames travel over the VM control channel. Mouse clicks, wheel scrolling, letters with Ctrl, common navigation keys and function keys use xdotool. This suits light utilities. Expect input latency and limited keyboard support. Each session has its own software display at 680 × 420, 1024 × 640 or 1280 × 720. Choose Actual size for 1:1 pixels. Dragging works with the pointer captured. Two sessions fit at 1024 MiB, with three available from 1536 MiB. Inactive displays stop requesting frames. There is no accelerated video, full window manager or native clipboard integration.

### Import packages

Expand **Import packages** in Store or Display. Choose a file or drop one into the picker, check the list and press Install. Use a signed Alpine 3.25 x86-64 APK with its original filename, up to 4 MiB. A local file is uploaded in chunks, checked with `apk verify` in the guest and installed for this boot. Network access may be necessary for dependencies. Expect a delay over the emulated serial port. A failed import shows the package log. Keep the original file for another boot. Windows installers, Android apps and Debian packages cannot be imported.

For repeatable installs, create a plain `.txt` file containing up to 24 Alpine package names, separated by whitespace or commas. Try `tree` and `jq`. Enable Linux internet access before installing the list. Export list saves the package names selected for future networked boots. No executable data or application files are included. Review each name before installing. Linux apps can access your guest files.

## Personal assistant

Open Nora with Alt+O. Expand **Local AI · scheduled study** and choose **Install local AI**. You can cancel or retry. The command-line alternative is `npm run model`. This downloads about 491 MB into `cache/assistant.gguf` and verifies its SHA-256. The host CPU runs Qwen 0.5B outside guest RAM. Keep free memory for the loaded model and context. No third-party inference key, HTTP model provider or separate inference server is required.

- Enter `Daily brief` to see pending work, the next lesson and the day’s top apps. Enter `Check RAM` to read the guest. `Search Linux` opens Browser search, `Play Linux` opens the playlist video, and `Open Linux apps` opens Display. Press Enter when Run action is shown. These actions use direct input. Generated replies and scheduled prompts cannot trigger them.
- Open Assistant in the server edition. Enter a prompt. Once Generate locally appears, select it or press Enter. The model uses relevant Academy text. Save answer in Notes keeps the reply in your local workspace. Find in notes & lessons performs a separate keyword search. The small model can give incorrect advice. Verify any code before running it.
- To plan work, enter a prompt such as “Give me a short quiz on Day 38”, set local time and optionally select Daily. Choose Schedule. You can close the tab. Reopen Assistant to read the latest answer or keep it in Notes. Remove schedule clears that item.
- The Node process checks every five seconds, runs one generation at a time, retries failures after five minutes and handles a missed day once on return. The server holds up to 24 items. Results are limited to 220 generated tokens. Only the last two local answers and their questions can be reused in this Nora window. Turn off follow-ups or choose Clear chat to discard them. Scheduled prompts and direct controls receive no conversation history.
- Scheduled prompts and latest results are plaintext in `cache/personal/schedule.json`. They are shared by clients on this computer using the same server. They survive browser Reset. A browser backup excludes them. Store the project in a private, unsynced location if you want to avoid cloud synchronization. Ignoring files in Git does not disable OneDrive.
- Search, Wikipedia and opening a message draft are separate, explicit online actions. The model cannot execute commands, read arbitrary host files or send messages.

Choose **Explain day** or **Quiz me** and review the suggested question before pressing Enter. Stop generating interrupts the current local answer. Try `Open XTerm`, `Find Linux package xeyes`, `List Linux apps` and `Switch to Linux app 1`. These direct actions use the ordinary app and focus checks. Nora does not automatically install search results.

### Windows startup

Run only one instance for this workspace. To start on Windows sign-in, use PowerShell from the repository after building and downloading the model. Skip registration if Task Scheduler already lists Orbit study server.

```powershell
.\startup.ps1
Start-ScheduledTask -TaskName 'Orbit study server'
Get-ScheduledTask -TaskName 'Orbit study server'
```

Use **Start Orbit.cmd** to start the registered task on demand and open the desktop. `node open-orbit.mjs` performs the same readiness check without opening a tab. For an earlier registration from this directory, stop it and run `.\startup.ps1 -Update` before starting it again. The update checks the workspace and task action. It leaves triggers and privileges alone. If a previous version left a server listening, make sure it belongs to this project and close it before starting the updated task.

The task runs Node as the current user with limited privileges, no stored password and no fixed execution deadline. It requests five restart attempts after failures. The PC must be awake, signed in and running the server. On a different platform keep `npm run server` running with a process supervisor on an awake host. The application binds only to 127.0.0.1. Keep the workspace path and installed Node executable stable.

After stopping the task, allow a few seconds for the background listener to close. To stop and unregister the sign-in task, save work, close Orbit tabs and use the following commands.

```powershell
Stop-ScheduledTask -TaskName 'Orbit study server'
.\startup.ps1 -Remove
```

For updates, close all VM tabs before rebuilding the guest. Stop the scheduled server, rebuild, then start the existing task. After a failed build fix the error before launching the VM. A new frontend can require a matching guest protocol.

## Storage recovery

Settings displays synced home usage. Web Locks protect a workspace against simultaneous writers in supported browsers. The guest sends changed regular files in 24 KiB blocks and tracks removals. IndexedDB stores a complete snapshot. Reboot restores large files through a staging file. A failed chunk is retried and the guest can request a restart at zero. A newly created VM restores from the beginning. Browser Reset does not erase server drives.

Keep virtual drive backups outside the repository. Close all VM tabs and stop the server before maintenance. Use the drive size in MiB. The example targets 256 MiB.

```powershell
node drive.mjs check 256
node drive.mjs backup 256 D:\Backups\orbit-256.raw
node drive.mjs restore 256 D:\Backups\orbit-256.raw
```

Check validates size and basic FAT32 header fields. Backup refuses to overwrite an existing destination. Restore checks the source, copies it, preserves the previous disk under a timestamped name and switches to the new image. Allow enough free space for both. For first boot a marker allows formatting to retry only after checking the entire marked disk is blank. A damaged or partially formatted disk needs an independent backup and filesystem recovery. Header checks alone cannot establish filesystem integrity.

## Publishing the download page

The [live site](https://priyanshubishtme.github.io/orbit/) is the root of the separate `gh-pages` branch. The source-only ZIP tracks Orbit main. The Windows kit is generated from a particular clean commit and contains an unsigned desktop host, not a standalone installer. Browser visitors do not connect to a database. Ordinary setup uses static defaults.

1. Install dependencies with `npm ci`. With an authorized account, supply the pooled release connection as `ORBIT_RELEASE_DATABASE_URL` only in the publishing process. Keep it out of source files, logs and all `VITE_` variables. To initialize an empty branch, run `node download/releases.mjs --init`. This creates one table and inserts the default row only if missing.
2. To use the Neon release manifest for the source-only link, run `npm run build:release`. It validates the version and accepts only this repository’s main ZIP or matching version tag ZIP. The sanitized snapshot stays in ignored `cache/`. Never publish that directory.
3. On Windows x64, commit the source and run `npm run package:windows`. This rebuilds the site with the default source-only link and creates `dist/download/Orbit-Windows-Source.zip` from the clean commit. The kit contains only tracked source plus the freshly built unsigned host, its WebView2 libraries and notices. It excludes generated guests and models. Since this rebuilds the site, it replaces any prior Neon-based site output.
4. Run `node download-test.mjs` against the resulting build. For a local walkthrough recording add `--demo`. The tests use Edge, Playwright Firefox and WebKit. Install missing test binaries with `npx playwright-core install firefox webkit ffmpeg`.
5. In a separate clean `gh-pages` checkout, copy the contents of `dist/download` to its root. Retain `.nojekyll`. Check the staged diff, commit and push without force. Verify the public pages, kit, source-only ZIP and interactive preview. Do not publish the parent `dist` or any generated guest images.
