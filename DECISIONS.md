# Orbit decisions

Orbit is the product name across the site, guest and lessons. This release changes only Orbit. The archived workspaces, private references, recordings, credentials, generated guests and local drives stay outside Git. The wallpaper and icon are original. The study desktop draws on the supplied recordings and screenshots.

## Continuity

The guest hostname stays orbit. Version 1 backups, the existing localStorage key and the existing IndexedDB name remain compatible. Origin changes require export and restore. The public repository contains active source and build recipes. Development history from private repositories stays separate.

## Runtime and privacy

- Keep the fast-to-install browser runtime and add a private single-client QEMU server for x86-64, larger RAM and optional Linux downloads. Keep internet and virtual disks off until selected. Give each drive size a separate file so switching sizes cannot truncate the previous disk.
- Settings distinguish guest RAM, the regular home sync limit and persistent server disk space. The browser controls its own physical storage. Use the host browser for full graphical sites and Links for text browsing in Linux.
- The shell, editor runs and checks operate as the student user. The package helper validates individual Alpine names and limits removal to packages selected this boot. Root filesystem changes last one boot. Use personal projects only. The environment is unsuitable for hostile submissions or multiple users.
- Track active Orbit windows and domain launch counts locally. Screen time excludes hidden tabs and two minutes of inactivity stops accrual unless video is playing. Focus is a configurable study aid. Settings and Me remain reachable. A focus session can be ended early.
- Assistant searches local content without model keys. Network lookups require an explicit action. Messaging opens a draft for user review. No unattended sending or system-wide monitoring.

## Lessons and imports

The original Academy path stays independent of the imported CodeCrafters library. Signed-in course materials were unavailable. The additional request about four tasks and importing code did not identify matching files in the accessible workspace. Support user-selected multi-file and directory imports, test with 40 generated modules and discover standard Python unittest cases. Import never runs code automatically.

AGENTS.md calls for coherent commits around 500 changed code lines or earlier at a milestone.

## Always-on study service

Use local Qwen inference on the host CPU so the assistant can keep working while the guest and browser are closed. A limited per-user Windows logon task starts the loopback server. The process checks saved prompts every five seconds and retains only the latest answer per schedule. It catches up after sleep. No cloud fallback, account credentials or API key are required. The server and the scheduled prompts share a trust boundary on the same machine.

A small model gave an incorrect expansion of RAM during testing. The generator now looks up relevant original readings, supplies them to the model and shows the source. Scheduled output stays advisory. The model has no authority to message contacts or execute generated code.

## Linux graphics and storage

Use a single Xvfb framebuffer inside Alpine. Send compressed frames through the existing control connection so the guest has no public display listener. Search Alpine main and community and store selections in the same profile. Reinstall on networked starts because the root filesystem is transient. Use 1 GiB as the server minimum for the expanded offline image. XTerm, XClock and XCalc are small enough for the software display.

Retain one complete IndexedDB home snapshot for export compatibility. Compare guest metadata and send changed files and removals. Write restored large files to staging before renaming. A local Web Lock prevents another tab writing the same workspace. Disk repair is conservative. Only a marked, fully blank disk qualifies for reformatting after an interrupted first boot.

## Academy design

The [public Shell](https://app.codecrafters.io/courses/shell/overview) and [Redis](https://app.codecrafters.io/courses/redis/overview) project overviews informed stage grouping. The phrase “Learn Holly Lessons” did not identify a specific accessible course. The app keeps its 90-day numbering and prior progress. Each track now has a stage map, experiment, test-run count and post-pass solution. The expanded stages use original Python, examples and Linux tests. No signed-in materials or third-party solution assets were imported.

## Local workstation update

Treat custom apps as packages from the configured Alpine x86-64 repositories. Bundle three small offline apps and protect dependencies during removal. Keep networking opt-in. Use session updates to preserve the pinned boot environment. Keep the CPU assistant in the loopback server edition and hide it on static hosts. HTML previews use a sandbox with scripts disabled.

Use the public MIT project repositories to provide instructions and starter code without an account. Preserve the 90-day sequence and storage keys. Keep self-review distinct from automated results. The twelve introductory checks are Orbit implementations.

## Desktop and project selection

Adapted original app icons and the Bloom, Ember and Lagoon wallpaper renderer from the archived Typo desktop. The live Typo project was left alone. The new large clock, open landscape, study controls and separate app shortcuts reflect the supplied references. Returning profiles keep their saved preferences.

Selected public projects with a Python entry point and useful local exercises. Included two early-access machine learning projects with small fixtures. Transformed launcher commands to the saved Python paths, selected Python variants, skipped unrelated large-file assets and preserved the upstream notices. The hosted service and personal account are independent.

When a reload races the previous guest shutdown, retry the initial socket handshake up to four times. After a successful connection, a disconnect still stops the machine to avoid replaying user commands.

## Integrated desktop

- Kept the single Orbit identity, existing local storage keys, guest paths and separate browser profiles. The Store installs optional desktop modules without a package registry. Alpine downloads still require explicit guest internet access.
- Use one origin for the installed app and the web desktop. The Windows launcher checks the existing limited sign-in task and opens the default browser. An installed window still needs the loopback server for private features. A parent-process check shuts down the background listener when Task Scheduler stops the wrapper.
- Embed permitted HTTPS pages and YouTube videos directly. Use an external tab for restricted pages and search providers. Do not proxy around frame restrictions, copy login cookies or read third-party page contents. Record only the original domain and foreground duration for activity. Saved favorites, source notes and video links can contain full URLs.
- Keep private AI in the local edition. Direct actions use a fixed set of handlers. A generated answer, a scheduled prompt and text from websites cannot run a command. The daily brief is compiled from local data. The memory check reads the guest kernel. Existing Board users choose when to import their list into My day.
- Keep terminal and X11 launch choices separate for discovered Alpine executables. Display supports one active application. The launcher checks current installations so removed or failed packages disappear. Input helpers target the active guest application.
