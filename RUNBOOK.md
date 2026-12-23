# Orbit operations

## Linux desktop programs

Use [the local server](http://127.0.0.1:4180/). Select Server with 1024 MiB or more. The browser-only preview has no X display.

1. Wait for Linux online. Open Display and choose XTerm, XClock or XCalc. All three ship in the server image. Rebuild older installations with npm run build:server while the VM is stopped.
2. Click inside the display to focus. Try `touch from-xterm` and open Files to see the result. Shift+Tab leaves the canvas. Closing or replacing the app ends it. Save first.
3. For more programs enable Internet access under System and choose Save and reboot. This allows guest access to the internet and your LAN. Use trusted projects only.
4. In Display search for xeyes, select Install and choose Open in X11. For terminal tools type an exact name such as tree, choose Install by name and run it from Terminal. Search returns up to 30 matches. Custom packages expose up to 60 commands in /usr/bin. Choose Run in XTerm for interactive text programs. Libraries may have no command.
5. Close the app before uninstalling. Selected packages download again on networked boots. Forget removes a failed selection. A package may need additional services, memory, hardware or configuration. Use Settings → Linux Update to check the repositories and upgrade tracked packages in the current guest. A reboot returns to the pinned image. The kernel and manually bundled files require a new build.

The display runs Xvfb inside Linux with TCP listening disabled. Compressed screen frames travel over the VM control channel. Mouse clicks and common keys use xdotool. This suits light utilities. Expect input latency and limited keyboard support. One 680 × 420 display is available. There is no accelerated video, full window manager or native clipboard integration.

## Personal assistant

Build the server and run `npm run model` once. This downloads about 491 MB into `cache/assistant.gguf` and verifies its SHA-256. The host CPU runs Qwen 0.5B outside guest RAM. Keep free memory for the loaded model and context. No third-party inference key, HTTP model provider or separate inference server is required.

- Open Assistant in the server edition. Enter a prompt. Once Generate locally appears, select it or press Enter. The model uses relevant Academy text. Save answer in Notes keeps the reply in your local workspace. Find in notes & lessons performs a separate keyword search. The small model can give incorrect advice. Verify any code before running it.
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
