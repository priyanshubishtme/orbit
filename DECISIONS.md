# Orbit decisions

## Study room

- The room reuses the existing Focus timer and daily tasks rather than creating a second source of progress. Room scenes and the small vision board stay in the existing local profile.
- Partner chat uses manually exchanged WebRTC invitations, supports two peers and holds messages only in memory. The browser may expose network addresses to the peer and STUN service. The interface states these limits and does not pretend the two-person connection is a public shared room. Users choose when to connect. Cross-network reliability remains unverified.
- Activity numbers are estimates of foreground activity inside Orbit. We do not invent operating-system-wide monitoring or claim that inaccessible embedded pages are measured precisely.
- The updated Windows host allows only explicitly listed HTTPS hostnames for top-level Browser navigation during Focus. Lists use exact matches, can be edited before a session and do not automatically include subdomains. Existing pages close on session start. Embedded frames and external applications remain outside this control. Browser-only mode continues to block Browser during Focus.

## Desktop actions and compatibility

- Package labels describe checked examples and unverified packages. An Alpine catalog match alone does not establish whether a program will launch or satisfy its runtime requirements.
- Right-click menus reuse the existing actions for desktop shortcuts, windows and files. Text fields and website surfaces keep their own context menus. Focus restrictions and existing confirmation prompts remain in effect.
- Generated `nora-orbit.png` as a transparent original character with the image generation tool. The prompt requested a calm floating indigo and teal guide with an orbital ring, restrained copper details, no text and no childlike proportions. The earlier character remains in the repository for history.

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

Use one Xvfb framebuffer per live Linux app inside Alpine. Send compressed frames through the existing control connection so the guest has no public display listener. Search Alpine main and community and store selections in the same profile. Reinstall on networked starts because the root filesystem is transient. Use 1 GiB as the server minimum for the expanded offline image. XTerm, XClock and XCalc are small enough for the software display.

Retain one complete IndexedDB home snapshot for export compatibility. Compare guest metadata and send changed files and removals. Write restored large files to staging before renaming. A local Web Lock prevents another tab writing the same workspace. Disk repair is conservative. Only a marked, fully blank disk qualifies for reformatting after an interrupted first boot.

## Academy design

The [public Shell](https://app.codecrafters.io/courses/shell/overview) and [Redis](https://app.codecrafters.io/courses/redis/overview) project overviews informed stage grouping. The phrase “Learn Holly Lessons” did not identify a specific accessible course. The app keeps its 90-day numbering and prior progress. Each track now has a stage map, experiment, test-run count and post-pass solution. The expanded stages use original Python, examples and Linux tests. No signed-in materials or third-party solution assets were imported.

## Local workstation update

Treat custom apps as packages from the configured Alpine x86-64 repositories. Bundle three small offline apps and protect dependencies during removal. Keep networking opt-in. Use session updates to preserve the pinned boot environment. Keep the CPU assistant in the loopback server edition and hide it on static hosts. HTML previews use a sandbox with scripts disabled.

Use the public MIT project repositories to provide instructions and starter code without an account. Preserve the 90-day sequence and storage keys. Keep self-review distinct from automated results. The twelve introductory checks are Orbit implementations.

## Desktop and project selection

Adapted original app icons and the Bloom, Ember and Lagoon wallpaper renderer from the archived Typo desktop. The live Typo project was left alone. The new large clock, open landscape, study controls and separate app shortcuts reflect the supplied references. Returning profiles keep their saved preferences.

Selected public projects with a Python entry point and useful local exercises. Included two early-access machine learning projects with small fixtures. Transformed launcher commands to the saved Python paths, selected Python variants, skipped unrelated large-file assets and preserved the upstream notices. The hosted service and personal account are independent.

When a reload races the previous guest shutdown, retry the initial socket handshake up to four times. The Windows update below also covers resets during early boot.

## Integrated desktop

- Kept the single Orbit identity, existing local storage keys, guest paths and separate browser profiles. The Store installs optional desktop modules without a package registry. Alpine downloads still require explicit guest internet access.
- Use one origin for the installed app and the web desktop. Without the Windows executable, the launcher checks the existing sign-in task and opens the default browser. An installed window still needs the loopback server for private features. A parent-process check shuts down the background listener when Task Scheduler stops the wrapper.
- In the web edition, embed permitted HTTPS pages and YouTube videos directly. Use an external tab for restricted pages and search providers. Do not proxy around frame restrictions, copy login cookies or read third-party page contents. Record only the original domain and foreground duration for activity. Saved favorites, source notes and video links can contain full URLs.
- Keep private AI in the local edition. Direct actions use a fixed set of handlers. A generated answer, a scheduled prompt and text from websites cannot run a command. The daily brief is compiled from local data. The memory check reads the guest kernel. Existing Board users choose when to import their list into My day.
- Keep terminal and X11 launch choices separate for discovered Alpine executables. Display supports one active application. The launcher checks current installations so removed or failed packages disappear. Input helpers target the active guest application.


## Windows app and guided study

- Target x64 Windows on this PC. Build the WinForms host from source using the pinned WebView2 SDK. Keep the executable, runtime files and private profiles local. The shortcuts depend on this checkout. They launch the Windows host directly.
- Use a separate top-level browser control per site tab. Disable host objects and site messaging. Route HTTPS popups requested by the user into Orbit. Block external URI schemes. Retain a separate loopback workspace profile with the original storage keys. Moving between browsers requires a deliberate export and restore.
- Keep the installed host free of remote debugging. Compile a separate test host with temporary profiles and local debugging for automated checks. Use temporary ports for tests to avoid collisions with the normal listener and other local projects.
- Retry early serial interruptions up to four times for diskless guests, stopping retries when control traffic starts or input has been sent. An ambiguous socket loss after a networked guest connects requires manual recovery. Never replay a Linux command. Offer manual recovery after an interrupted session.
- Nora is an original animated desktop companion. Direct user commands execute through Orbit's handlers. The local Qwen model may propose a single supported action. The user reviews it before execution. Local answer generation, planning, scheduled questions and explicit web searches are separate operations.
- Treat adding apps as three workflows. Keep Alpine package installation, add named HTTPS shortcuts and let students launch files they build in Linux. Opening a Python or shell shortcut requires a separate Run action to start execution. Static HTML uses the existing locked-down preview.
- Offer goal setup without blocking returning users. Use the same lesson IDs across paths to preserve progress. Keep Codex as a practice prompt and use the public CodeCrafters library already in Orbit. No private course account or external AI credentials are required.
- Count time only inside Orbit and allow the user to pause it. The desktop browser reports the active hostname and a boolean for recent interaction or media playback. The model never receives page contents for monitoring. Domain study credit is explicit and applies to the whole hostname. It contributes once when Browser also counts as study.

## Personal study desktop

- Keep Orbit as the only brand. Use Nora as the companion name requested in the latest brief. Preserve existing profile and home storage keys. Make Tour optional for returning users.
- Follow [GNOME design principles](https://developer.gnome.org/hig/principles.html) and [Windows navigation guidance](https://learn.microsoft.com/en-us/windows/apps/design/basics/navigation-basics) by showing common actions first and giving long pages direct section controls. Use a shared visual language for app controls and keep accessible labels on icon buttons.
- Separate synced exercise files, a persistent virtual disk and guest RAM. Offer 512 MiB without X11 and 1–4 GiB with it. Keep the optional disk disconnected on a new profile to avoid allocating space without a choice. Keep server files private and exclude volumes from browser backups.
- The Store indexes Alpine main and community metadata. Downloads use the guest's [apk](https://docs.alpinelinux.org/user-handbook/0.1a/Working/apk.html) after explicit network opt-in. Search results are repository entries. A heavy application may fail with Orbit's software displays.
- Use the broad sequence of the local ML roadmap to guide original, dependency-free Python exercises. No local PDF or screenshot is in the repo. No separate 100-day web plan was found. The web studios use original briefs alongside the [MDN curriculum](https://developer.mozilla.org/en-US/curriculum/). Small repeated projects and [spaced practice](https://www.learningscientists.org/blog/2016/8/18-1) inspired Flashcards. External course accounts and dashboard data remain on their providers.
- The Windows setup uses [QEMU for Windows](https://qemu.weilnetz.de/w64/2026/) only when QEMU is missing. Check the pinned SHA-512 before local extraction. Keep the model optional and preserve startup preferences.
- Generated `nora.png` with the built-in imagegen tool in transparent generation mode. The prompt follows.

> Original stylized 3D product illustration of Nora, a friendly tiny retro-futurist study robot for the Orbit desktop. A cream rounded CRT monitor head with orange enamel surround, very dark glossy curved screen, a pair of glowing happy pale yellow pixel eyes and tiny smiling mouth. Subtle kitten ears formed by antenna housings, circular silver ear joints. Small ivory body, dark charcoal joints, chunky little boots, one mitten raised in greeting and the other holding a teal notebook. Slight three-quarter view turned to viewer’s left and making eye contact. Studio lighting, premium tactile vinyl, legible silhouette at small sizes. Transparent background, full body large in a square with a narrow safety margin, no ground, no text, no logo, no pedestal, no other objects.

## Download and desktop update

- Read “Nairobi” as Nora, the existing local assistant. Keep the current Orbit name and browser storage keys. Do not place a model or Linux backend on the public preview.
- Publish only the guide and its static artwork to GitHub Pages. Keep the ZIP URL on the project repository. Use a dedicated Neon project for the deployment manifest and validate it before publishing. No telemetry, personal accounts or study data are needed.
- Use a temporary display per Linux app rather than sharing focus between unrelated programs. Select the resolution before opening an app. Hidden displays do no polling for frames. Limit concurrency by guest size.
- A signed file is temporary. Package lists use Alpine repositories for dependencies and can be installed again on reboot. Verify signatures before allowing local files on the transient image. No host shell receives an imported filename.
- Match reduced effects to reported device capacity and guest RAM, with a saved user override. A reading list records only links deliberately saved by the user and omits query strings except YouTube video IDs.
- Create a fresh Typo branch from beta commit `88eff16`, preserving the eleven beta commits absent from the earlier extraction. Keep the profile service, Titan Hunt and typing drills. Leave the old extraction branch, the original beta checkout and the PR unmerged.

## Website and Windows kit

- Use the existing Orbit mark in the site and desktop preview. The public preview is an isolated interactive illustration: its task list, sample lesson, settings, notes and timer do not access an installed workspace or claim to run Linux or a model.
- Offer a Windows source kit built from a clean commit with an unsigned host executable and the WebView2 files it needs. The executable still depends on the installed checkout and local Linux setup; do not label the kit a standalone installer. Keep VM images, model weights, credentials and private files out of the archive. Preserve the separate GitHub source-only ZIP.
- Keep the homepage concise, with feedback and FAQ near the footer; place setup, memory guidance, requirements and architecture on their dedicated pages. Preserve older homepage fragment links through redirects. The preview chart reports only the user's current preview activity, not invented productivity improvements or installed-workspace data.

## Study room and setup

- Treat Vira as the user's study-room design reference and retain Orbit as the product name and preserve existing storage keys. Offer locally saved, accessible desk decoration and a small walkable WebGL view. Do not fabricate a leaderboard or represent a local chat as a hosted call.

## Web circle scope

Keep the per-guest inbound limit on the host. Allow larger aggregate bursts on the guest's single link to the host, since that link carries the entire circle. Exercise simultaneous traffic through a local signaling harness to avoid imposing test traffic on the public service. Keep cross-network speech quality as a separate release check.

Returning visitors keep their existing room. New visitors start in Lakeside loft. Choosing a specific scene from the homepage applies that room and its default furniture. The normal room link preserves saved choices.

Keep Linux and the Windows kit independent. Default to four seats and offer eight-seat circles on the static website with one-to-one calls, opt-in connections and host-only reporting. Use friendly per-circle rankings because browser timers are self-reported. Keep the private vision board separate from the existing localStorage state to avoid filling it with images.
