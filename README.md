# Orbit

A browser desktop with an emulated Linux computer, a 90-day programming course and a local workspace. Start with Academy and Terminal. No login, container daemon or server-side VM is needed.

## Run locally

Use Node.js 24 or newer, npm and Python 3.11 or newer available as python. Run in the orbit repository root.

```sh
npm ci
npm run build
npm run preview
```

Open http://localhost:4173/ in a current desktop Chromium browser. Wait for **Linux online**. In Terminal try the following.

```sh
uname -a
python3 -V
printf 'first file\n' > hello.txt
cat hello.txt
```

Open Files and select hello.txt. After editing, use Save or Ctrl+S. Files lists regular paths under home. Use the terminal for folders, renames and binary tools. Ctrl+K searches apps and lessons. Use the title bar to drag a window, double-click it to maximize, and drag its lower right corner to resize.

In Academy, expand the course reading, choose **Edit**, save the answer, then return to Academy and run the tests. The first 30 days take shell scripts. Python days use one function per module, with examples expressed as checks. Work through projects in order. Run python3 day40.py to try your shell after implementing its loop. Files from earlier steps are imported directly.

## Saving and recovery

Files in /home/student persist in IndexedDB on this browser profile and origin. Changes are sampled every four seconds. Use **Settings → Save now** before closing. The limit is 1 MiB total of regular files. Keep exercises small. Unsaved edits, links, empty directories, /tmp, processes and package changes do not survive reboot. Preferences, installed apps and passed days use localStorage. Stick to one tab and the same host and port.

Export makes a plaintext JSON backup. Treat it as private. Restore and Reset replace the current workspace and reboot. Only restore your own trusted backups. Run code you understand, since lesson tests run as the same Linux user as your files.

## Development and testing

The first build downloads pinned Alpine packages, kernel and firmware. Checksums are in guest/downloads.sha256. Subsequent builds use cache/. The build generates public/vm and bundles the site into dist. Serve only dist at the origin root with WebAssembly MIME support. Keep the source and dev server private.

- Run npm run dev after the first build and open http://localhost:5173/. Run npm test for 90 negative and 90 positive guest checks. It starts its own loopback test server. This takes several minutes.
- Run npm run preview and then npm run smoke in another terminal for the production desktop test. Run node settings-test.mjs against the preview to check window controls, memory options and file restoration. The suites launch fresh, disposable Edge profiles with Playwright. Set CHANNEL=chrome to use installed Chrome. Keep the default ports free.
- Run npm run build again after editing guest files. No browser test uses your own browser profile.

## Limits and licenses

The guest defaults to 256 MiB. The browser needs additional memory for the emulator, display, generated code and boot images. Only local loopback networking is configured. The store provides browser tools. Native Windows apps, 64-bit kernels or binaries, GPU workloads and desktop Linux packages with graphical display requirements are outside this build.

[v86](https://github.com/copy/v86) uses the [BSD two-clause license](https://github.com/copy/v86/blob/master/LICENSE). Its notice is copied into dist/vm/v86-license.txt. The Alpine guest, Linux kernel, BusyBox, Python, SeaBIOS and VGA BIOS have their own licenses. Upstream sources include [Alpine aports](https://gitlab.alpinelinux.org/alpine/aports), [Linux](https://kernel.org/) and [v86 firmware](https://github.com/copy/v86/tree/3d290f2/bios). Generated images are excluded from Git. Review corresponding source and notice obligations before redistributing builds.

See DECISIONS.md, REPORT.md and TODO.md for project scope, testing and known limits.
