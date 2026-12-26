# Component inventory and release checks

Orbit is a source repository. Model weights, guest images, QEMU executables, virtual disks and generated bundles are excluded. Keep these checks separate for each build you plan to distribute.

## Local builds

- [GUEST-PACKAGES.md](GUEST-PACKAGES.md) records the names, versions and declared licenses read from the pinned Alpine package metadata. After both guest builds, run `python guest/inventory.py` to recheck the input digests and refresh the inventory. Store downloads can change over time. In the running server guest use `apk info -v` and `apk info --license PACKAGE` for that session.
- The kernel and netboot inputs come from Alpine v3.22 x86 and v3.25 x86_64. [Alpine aports](https://gitlab.alpinelinux.org/alpine/aports) contains build recipes. [Linux](https://www.kernel.org/) and [BusyBox](https://busybox.net/) have source distribution requirements. Keep exact source archives, distribution patches, configurations and build scripts matching the binaries before any redistribution.
- The v86 BSD notice is copied into `dist/vm/v86-license.txt`. Firmware comes from the [pinned v86 BIOS directory](https://github.com/copy/v86/tree/3d290f2/bios). Check [SeaBIOS](https://www.seabios.org/) and VGA firmware source and licenses separately. The local server calls a separately installed [QEMU](https://www.qemu.org/).
- [Qwen2.5-0.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) is an optional local download. The model setup verifies the Q4_K_M file digest. Review its model card and license before sharing weights. The runtime uses [node-llama-cpp](https://github.com/withcatai/node-llama-cpp).
- Review the lockfile and installed LICENSE files when producing a frontend or server distribution. Preserve applicable notices, including xterm, Lucide and v86. Keep the Wikipedia attribution link and source in the reader. External course links point to their providers.

This inventory covers the base APK inputs. It does not constitute distribution clearance or a complete corresponding-source bundle.

## CodeCrafters library

[Shell](https://github.com/codecrafters-io/build-your-own-shell), [Redis](https://github.com/codecrafters-io/build-your-own-redis), [HTTP Server](https://github.com/codecrafters-io/build-your-own-http-server), [Git](https://github.com/codecrafters-io/build-your-own-git), [SQLite](https://github.com/codecrafters-io/build-your-own-sqlite), [Grep](https://github.com/codecrafters-io/build-your-own-grep), [DNS](https://github.com/codecrafters-io/build-your-own-dns-server), [Kafka](https://github.com/codecrafters-io/build-your-own-kafka), [Interpreter](https://github.com/codecrafters-io/build-your-own-interpreter), [BitTorrent](https://github.com/codecrafters-io/build-your-own-bittorrent), [Tokenizer](https://github.com/codecrafters-io/build-your-own-tokenizer) and [Inference Engine](https://github.com/codecrafters-io/build-your-own-inference-engine) supply public stage descriptions and Python starter code. Exact revisions are in course-pins.json. Each entry in library.json includes its source and complete MIT license. Keep those notices with copies. Academy displays the license below each stage. The Orbit checks run independently of CodeCrafters.

## Windows desktop host

The Windows build downloads [Microsoft.Web.WebView2 1.0.4370.26](https://www.nuget.org/packages/Microsoft.Web.WebView2/1.0.4370.26) from NuGet. The build verifies its SHA-256 digest and extracts the x64 loader, .NET Framework libraries, LICENSE.txt and NOTICE.txt to the local build output. The Evergreen Runtime is supplied by the host. Generated executables, SDK packages and profiles stay outside the repository.

## Experimental Windows installer

The online installer bundles the pinned [Node.js](https://nodejs.org/), [Python](https://www.python.org/) and [7-Zip](https://www.7-zip.org/) distributions and the corresponding 7-Zip source archive. The pins and hashes are in `native/build-installer.py`. Preserve the license files in the extracted distributions and the source archive when redistributing the installer. QEMU, Alpine packages, npm dependencies and the WebView2 bootstrapper are fetched during setup; they are not bundled in the executable. Review the applicable upstream terms and the release inventory before distributing a different build.
