# Component inventory and release checks

Orbit is a source repository. Model weights, guest images, QEMU executables, virtual disks and generated bundles are excluded. Keep these checks separate for each build you plan to distribute.

## Local builds

- [GUEST-PACKAGES.md](GUEST-PACKAGES.md) records the names, versions and declared licenses read from the pinned Alpine package metadata. After both guest builds, run `python guest/inventory.py` to recheck the input digests and refresh the inventory. Store downloads can change over time. In the running server guest use `apk info -v` and `apk info --license PACKAGE` for that session.
- The kernel and netboot inputs come from Alpine v3.22 x86 and v3.25 x86_64. [Alpine aports](https://gitlab.alpinelinux.org/alpine/aports) contains build recipes. [Linux](https://www.kernel.org/) and [BusyBox](https://busybox.net/) have source distribution requirements. Keep exact source archives, distribution patches, configurations and build scripts matching the binaries before any redistribution.
- The v86 BSD notice is copied into `dist/vm/v86-license.txt`. Firmware comes from the [pinned v86 BIOS directory](https://github.com/copy/v86/tree/3d290f2/bios). Check [SeaBIOS](https://www.seabios.org/) and VGA firmware source and licenses separately. The local server calls a separately installed [QEMU](https://www.qemu.org/).
- [Qwen2.5-0.5B-Instruct-GGUF](https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF) is an optional local download. The model setup verifies the Q4_K_M file digest. Review its model card and license before sharing weights. The runtime uses [node-llama-cpp](https://github.com/withcatai/node-llama-cpp).
- Review the lockfile and installed LICENSE files when producing a frontend or server distribution. Preserve applicable notices, including xterm, Lucide and v86. Keep the Wikipedia attribution link and source in the reader. External course links point to their providers.

This inventory covers the base APK inputs. It does not constitute distribution clearance or a complete corresponding-source bundle.
