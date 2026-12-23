# Orbit verification

The public main branch contains one browser desktop, the Alpine x86 guest builder, 90 lessons, three installable tools and the browser tests. No hosted site was deployed as part of the rename.

## Rename checks

- A clean npm ci and npm run build passed. The production preview booted Linux 6.12.115-0-lts i686 and Python 3.12.16 in Edge.
- The desktop smoke test checked the Orbit browser title and header, terminal-created file, editor, first lesson, Calculator, Focus, Board, search, orbit.json download, reload, reset and restore.
- Using RECHECK=1,4,10,15,36,40,88,90 with npm test, all eight targeted lessons accepted the reference answer and rejected the incorrect one. This includes every renamed exercise and the hostname check. The entire 90-day suite passed before the rename and was not repeated in full for this branding change.
- The guest uses 256 MiB by default, with 192 and 384 MiB options. The browser needs additional host memory. Regular home files are limited to 1 MiB total. Networking is loopback only.

See README.md for setup and TODO.md for remaining limitations.
