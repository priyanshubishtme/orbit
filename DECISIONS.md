# Orbit decisions

Orbit is the product name across the site, guest and lessons. This release changes only Orbit. The archived workspaces, private references, recordings, credentials, generated guests and local drives stay outside Git. The wallpaper and icon are original. The study desktop draws on the supplied recordings and screenshots.

## Continuity

The guest hostname stays orbit. Version 1 backups, the existing localStorage key and the existing IndexedDB name remain compatible. Origin changes require export and restore. The public repository contains active source and build recipes. Development history from private repositories stays separate.

## Runtime and privacy

- Keep the fast-to-install browser runtime and add a private single-client QEMU server for x86-64, larger RAM and optional Linux downloads. Keep internet and virtual disks off until selected. Give each drive size a separate file so switching sizes cannot truncate the previous disk.
- Settings distinguish guest RAM, the regular home sync limit and persistent server disk space. The browser controls its own physical storage. Use the host browser for full graphical sites and Links for text browsing in Linux.
- The shell, editor runs and checks operate as the student user. The package helper accepts a fixed list. Root filesystem changes last one boot. Use personal projects only. The environment is unsuitable for hostile submissions or multiple users.
- Track active Orbit windows and domain launch counts locally. Screen time excludes hidden tabs and two minutes of inactivity stops accrual unless video is playing. Focus is a configurable study aid. Settings and Me remain reachable. A focus session can be ended early.
- Assistant searches local content without model keys. Network lookups require an explicit action. Messaging opens a draft for user review. No unattended sending or system-wide monitoring.

## Lessons and imports

The Academy stays original. CodeCrafters appears as an external resource. Signed-in course materials were unavailable. The additional request about four tasks and importing code did not identify matching files in the accessible workspace. Support user-selected multi-file and directory imports, test with 40 generated modules and discover standard Python unittest cases. Import never runs code automatically.

AGENTS.md calls for coherent commits around 500 changed code lines or earlier at a milestone.

## Always-on study service

Use local Qwen inference on the host CPU so the assistant can keep working while the guest and browser are closed. A limited per-user Windows logon task starts the loopback server. The process checks saved prompts every five seconds and retains only the latest answer per schedule. It catches up after sleep. No cloud fallback, account credentials or API key are required. The server and the scheduled prompts share a trust boundary on the same machine.

A small model gave an incorrect expansion of RAM during testing. The generator now looks up relevant original readings, supplies them to the model and shows the source. Scheduled output stays advisory. The model has no authority to message contacts or execute generated code.

## Linux graphics and storage

Use a single Xvfb framebuffer inside Alpine. Send compressed frames through the existing control connection so the guest has no public display listener. Use the existing package allowlist and store selections in the same profile. Reinstall on networked starts because the root filesystem is transient. Reserve graphical downloads for guests with at least 1 GiB RAM. XTerm, XClock and XCalc are small enough for the software display.

Retain one complete IndexedDB home snapshot for export compatibility. Compare guest metadata and send changed files and removals. Write restored large files to staging before renaming. A local Web Lock prevents another tab writing the same workspace. Disk repair is conservative. Only a marked, fully blank disk qualifies for reformatting after an interrupted first boot.

## Academy design

The [public Shell](https://app.codecrafters.io/courses/shell/overview) and [Redis](https://app.codecrafters.io/courses/redis/overview) project overviews informed stage grouping. The phrase “Learn Holly Lessons” did not identify a specific accessible course. The app keeps its 90-day numbering and prior progress. Each track now has a stage map, experiment, test-run count and post-pass solution. The expanded stages use original Python, examples and Linux tests. No signed-in materials or third-party solution assets were imported.
