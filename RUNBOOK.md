# Orbit operations

## Linux desktop programs

Use [the local server](http://127.0.0.1:4180/). Open Settings, select Server and **1024 MiB or more**, enable Internet access and choose Save and reboot. This allows guest access to the internet and your LAN. Only use trusted exercises. The browser-only preview has no X display.

1. Wait for Linux online. Open Store and choose Download beside XCalc, XClock or XTerm.
2. The first install downloads the Alpine X server, fonts and dependencies. In testing the guest reported roughly 274 MiB of installed packages including the shared stack. Installation can occupy the guest connection for several minutes. Keep the tab open.
3. Choose Open. Click inside the display to focus. In XTerm try `pwd` and `touch from-xterm`. Refresh Files to see the result. Use Shift+Tab to leave the canvas.
4. One 680 × 420 X display runs one foreground app. Closing the display ends the app. Save work before switching. Opening a new app replaces the running one.
5. Close the app before choosing Uninstall. Shared dependencies stay until reboot. On each networked boot Orbit downloads your selected packages again. Choose Forget on a failed reinstall to stop retrying it.

The display runs Xvfb inside Linux with TCP listening disabled. Compressed screen frames travel over the VM control channel. Mouse clicks and common keys use xdotool. This suits light utilities. Expect input latency and limited keyboard support. There is no arbitrary installer, accelerated video, full window manager or native clipboard integration.

## Personal assistant

Build the server and run `npm run model` once. This downloads about 491 MB into `cache/assistant.gguf` and verifies its SHA-256. The host CPU runs Qwen 0.5B outside guest RAM. Keep free memory for the loaded model and context. No third-party inference key, HTTP model provider or separate inference server is required.

- Open Assistant in the server edition. Enter a prompt. Ask locally searches personal notes and lessons. Generate locally uses the model and relevant Academy text. The small model can give incorrect advice. Verify any code before running it.
- To plan work, enter a prompt such as “Give me a short quiz on Day 38”, set local time and optionally select Daily. Choose Schedule. You can close the tab. Reopen Assistant to read the latest answer or keep it in Notes. Remove schedule clears that item.
- The Node process checks every five seconds, runs one generation at a time, retries failures after five minutes and handles a missed day once on return. The server holds up to 24 items. Results are limited to 220 generated tokens. A manual question is independent of past conversations.
- Scheduled prompts and latest results are plaintext in `cache/personal/schedule.json`. They are shared by clients on this computer using the same server. They survive browser Reset. A browser backup excludes them. Store the project in a private, unsynced location if you want to avoid cloud synchronization. Ignoring files in Git does not disable OneDrive.
- Search, Wikipedia and opening a message draft are separate, explicit online actions. The model cannot execute commands, read arbitrary host files or send messages.

### Windows startup

Run only one instance for this workspace. To start on Windows sign-in, use PowerShell from the repository after building and downloading the model. Skip registration if Task Scheduler already lists Orbit study server.

```powershell
.\startup.ps1
Start-ScheduledTask -TaskName 'Orbit study server'
Get-ScheduledTask -TaskName 'Orbit study server'
```

The task runs Node as the current user with limited privileges, no stored password and no fixed execution deadline. It requests five restart attempts after failures. The PC must be awake, signed in and running the server. On a different platform keep `npm run server` running with a process supervisor on an awake host. The application binds only to 127.0.0.1. Keep the workspace path and installed Node executable stable.

To stop and unregister the sign-in task, save work, close Orbit tabs and use the following commands.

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
