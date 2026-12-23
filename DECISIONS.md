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
