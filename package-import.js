import { ArrowDownToLine, FolderUp, PackageCheck, createElement } from "lucide";
import { online, request } from "./machine.js";

import {readSelection} from "./package-names.js";

export function packageImport({
  el,
  btn,
  panel,
  live,
  installed,
  wanted,
  change,
  lock,
}) {
  const area = el(panel, "details", null, "apk-import");
  const head = el(area, "summary", "Import packages");
  head.prepend(createElement(FolderUp));
  const body = el(area, "div", null, "apk-pick");
  const pick = el(body, "input");
  pick.type = "file";
  pick.accept = ".apk,.txt";
  pick.hidden = true;
  const choose = btn(body, "Choose file", () => pick.click(), FolderUp);
  const note = el(body, "div");
  el(note, "strong", "Drop a signed Alpine package or a list here");
  el(
    note,
    "small",
    "Alpine 3.25 x86-64 · .apk up to 4 MiB for this boot, or a .txt list of package names for future boots. Android files are incompatible.",
  );
  const exportList = btn(
    body,
    "Export list",
    () => {
      const blob = new Blob([[...wanted].sort().join("\n") + "\n"], {
        type: "text/plain",
      });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = "orbit-packages.txt";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    },
    ArrowDownToLine,
  );
  const review = el(area, "div", null, "apk-review");
  const message = el(area, "output");
  const meter = el(area, "progress");
  meter.ariaLabel = "Upload to Linux";
  meter.hidden = true;
  let current = 0;
  const update = () => {
    exportList.disabled = !wanted.size;
    exportList.title = "Packages selected for networked boots";
    choose.disabled = lock.busy;
  };
  update();
  body.ondragover = (e) => {
    e.preventDefault();
    body.classList.add("over");
  };
  body.ondragleave = () => body.classList.remove("over");
  body.ondrop = (e) => {
    e.preventDefault();
    body.classList.remove("over");
    preview(e.dataTransfer.files[0]);
  };
  pick.onchange = () => {
    preview(pick.files[0]);
    pick.value = "";
  };
  async function preview(file) {
    if (!file || lock.busy) return;
    const id = ++current;
    message.textContent = "";
    review.replaceChildren();
    try {
      let names;
      const archive = file.name.endsWith(".apk");
      if (archive) {
        const name =
          /^([a-z0-9][a-z0-9._+-]{0,75})-[0-9][a-zA-Z0-9_.+~]*-r\d+\.apk$/.exec(
            file.name,
          )?.[1];
        if (!name || !file.size || file.size > 4 * 1024 * 1024)
          throw Error(
            "Choose an original Alpine name like tree-2.2.1-r0.apk, up to 4 MiB.",
          );
        names = [name];
      } else {
        if (!/\.txt$/i.test(file.name) || file.size > 8192)
          throw Error("Choose an Alpine .apk or .txt list up to 8 KiB.");
        names = readSelection(await file.text());
        if (id !== current) return;
      }
      const todo = names.filter((n) => !installed.has(n));
      el(
        review,
        "strong",
        file.name + " · " + Math.ceil(file.size / 1024) + " KiB",
      );
      el(
        review,
        "p",
        names
          .map((n) => n + (installed.has(n) ? " (installed)" : ""))
          .join("  ·  "),
      );
      if (!todo.length) return;
      if (!archive && !live.network)
        throw Error(
          "Turn on downloads and reboot before installing a package list.",
        );
      el(
        review,
        "small",
        archive
          ? "Linux checks the signature and package name. Trusted apps can read your Linux files. " +
              (live.network
                ? "Dependencies may download."
                : "Offline imports need dependencies already in Linux.")
          : "Only install packages you trust. Linux will download these selections again on networked boots.",
      );
      const row = el(review, "div", null, "row");
      btn(
        row,
        "Install " +
          todo.length +
          (todo.length === 1 ? " package" : " packages"),
        async () => {
          if (!online || lock.busy) {
            message.textContent = "Wait for Linux and any current import.";
            return;
          }
          lock.busy = true;
          update();
          row.hidden = true;
          let count = 0;
          const errors = [];
          meter.hidden = false;
          try {
            if (archive) {
              meter.max = file.size;
              meter.value = 0;
              for (let offset = 0; offset < file.size;) {
                message.textContent = "Sending to Linux…";
                const bytes = new Uint8Array(
                  await file.slice(offset, offset + 24576).arrayBuffer(),
                );
                const pos = await request("packagePart", [
                  offset,
                  btoa(String.fromCharCode(...bytes)),
                ]);
                if (pos !== offset + bytes.length)
                  throw Error(
                    "Upload interrupted. Rebuild the Linux guest if upgrading Orbit.",
                  );
                meter.value = offset = pos;
              }
            }
            for (const name of todo) {
              message.textContent =
                (archive
                  ? "Checking signature and installing "
                  : "Installing ") +
                name +
                "…";
              if (!archive) {
                meter.max = todo.length;
                meter.value = count;
              }
              if (installed.has(name) || (await change(name, true, archive)))
                count++;
              else errors.push(name);
            }
            message.textContent =
              "Installed " +
              count +
              " of " +
              todo.length +
              "." +
              (errors.length
                ? " Check the package log below for " + errors.join(", ") + "."
                : " Open from the list below or the launcher.");
          } catch (e) {
            message.textContent = e.message;
          } finally {
            lock.busy = false;
            meter.hidden = true;
            review.replaceChildren();
            update();
          }
        },
        PackageCheck,
        "primary",
      );
      btn(row, "Cancel", () => review.replaceChildren());
    } catch (e) {
      message.textContent = e.message;
    }
  }
  return update;
}
