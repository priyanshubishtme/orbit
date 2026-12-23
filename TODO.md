# Orbit delivery checklist

## Implemented

- [x] Send changed files and deletions, restore large files through resumable chunks, guard concurrent tabs and show home storage usage.
- [x] Add independent disk check, backup and restore commands and test interrupted first allocation with disposable images.
- [x] Bundle XCalc, XClock and XTerm offline and add Alpine search, install, launch, removal and package updates. Add curl and SQLite, and remember Linux package selections across networked boots.
- [x] Provide CPU-only local model inference and recurring prompts with a Windows sign-in task. Keep credentials and model weights outside Git.
- [x] Expand shell quoting and pipelines, RESP2 command parsing, framed TCP calls, editor undo and HTML previews. Add project experiments, stages and grading inputs.
- [x] Exercise keyboard navigation, secondary-tab protection, multiple browser engines, VP8 playback, low-RAM reboot and boot timing. Generate a pinned base guest license inventory.
- [x] Import 418 public CodeCrafters stage descriptions with source pins, notices, Python starters and first-stage checks.
- [x] Restore original desktop icons and wallpapers, add visual preferences and fit Academy navigation to narrow windows.

## Scope and release gates

- A server with power, an active login and a running process is required for continuous local work. A personal laptop cannot compute during sleep or shutdown.
- Desktop restrictions apply inside Orbit. External tracking, OS-wide blocking and automatic Gmail or WhatsApp delivery have no implementation. Drafts require manual sending.
- X11 offers a single active app, basic input and a fixed framebuffer. Additional Alpine packages may require unsupported services or hardware. Internet access is needed to reinstall selections.
- Interrupted transfers can resume within the running VM. New VMs start at the last committed browser snapshot. Disk checks cover headers and allocation, without filesystem repair.
- The original path and imported MIT library have separate progress. The Redis and RPC labs cover teaching subsets. Full Redis compatibility, HTTP/2 and protobuf are outside these lessons. The twelve imported projects have local first-stage checks. Later stages use manual review. Private account materials and hosted graders are absent.
- Before distributing VM images, collect corresponding source and remaining firmware notices. See [NOTICES.md](NOTICES.md). The source release contains no generated images or model weights.
