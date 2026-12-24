import {
  Activity,
  Cpu,
  HardDrive,
  ArrowUp,
  Folder,
  Download,
  RefreshCw,
  createElement,
} from "lucide";
import { request, save, online } from "./machine.js";
import "./system.css";

const usage = (n) =>
  n >= 1073741824
    ? (n / 1073741824).toFixed(2) + " GiB"
    : n >= 1048576
      ? (n / 1048576).toFixed(1) + " MiB"
      : Math.ceil(n / 1024) + " KiB";
export function monitor(p, { el, btn, live, launch, windows, state, persist }) {
  const wrap = el(p, "section", null, "telemetry");
  const metrics = [];
  for (const [name, icon] of [
    ["Memory", Cpu],
    ["Processes", Activity],
    ["Drive", HardDrive],
  ]) {
    const card = el(wrap, "div");
    const label = el(card, "small", name);
    label.prepend(createElement(icon));
    const value = el(card, "strong", "…");
    const bar = el(card, "progress");
    bar.setAttribute("aria-label", name);
    const caption = el(card, "span");
    metrics.push((text, desc, used, total) => {
      value.textContent = text;
      caption.textContent = desc;
      bar.hidden = !total;
      bar.max = total || 1;
      bar.value = used || 0;
    });
  }
  const info = el(p, "small", "Waiting for Linux…", "system-info");
  let busy = false;
  async function sample() {
    if (!wrap.isConnected) {
      clearInterval(timer);
      return;
    }
    if (busy || !online || document.hidden || windows.get("Settings")?.hidden)
      return;
    busy = true;
    try {
      const m = await request("monitor");
      metrics[0](
        m.total - m.free + " MiB",
        m.free + " MiB available",
        m.total - m.free,
        m.total,
      );
      metrics[1](m.processes + " active", "1 min load · " + m.load.toFixed(2));
      metrics[2](
        m.disk ? usage(m.disk[1] - m.disk[0]) : "Detached",
        m.disk
          ? "free of " + usage(m.disk[1])
          : live.drive
            ? "Check mount"
            : "Optional storage",
        ...(m.disk || []),
      );
      info.textContent =
        "Linux " +
        m.kernel +
        "   ·   " +
        Math.floor(m.uptime / 60) +
        " min uptime   ·   updated " +
        new Date().toLocaleTimeString();
    } catch (e) {
      info.textContent = e.message;
    } finally {
      busy = false;
    }
  }
  const timer = setInterval(sample, 5000);
  sample();
  windows
    .get("Settings")
    .controller.signal.addEventListener("abort", () => clearInterval(timer), {
      once: true,
    });
  if (live.engine === "Server") {
    const row = el(p, "div", null, "row drive-choices");
    for (const size of [2048, 4096]) {
      const b = btn(
        row,
        (live.drive === size ? "Browse " : "Attach ") + size / 1024 + " GiB",
        async () => {
          if (!online) throw Error("Wait until Linux is online.");
          if (live.drive === size) return launch("Files")?.drive?.();
          if (windows.get("Editor")?.panel.dirty)
            throw Error("Save your editor changes before switching disks.");
          if (
            !confirm(
              "Save home and reboot with a separate " +
                size / 1024 +
                " GiB drive? Other drive images stay on this PC.",
            )
          )
            return;
          await save();
          state.drive = size;
          persist();
          location.reload();
        },
        HardDrive,
      );
      b.title = "Persistent disk at /mnt/drive";
    }
  }
}

export function fileDrive(p, bar, { el, btn, live, launch, notice }, back) {
  const button = btn(
    bar,
    live.drive ? live.drive / 1024 + " GiB drive" : "Set up drive",
    () => p.drive(),
    HardDrive,
  );
  if (live.engine !== "Server") button.hidden = true;
  p.drive = () => (live.drive ? browse("") : launch("Settings")?.system());
  async function browse(path) {
    p.replaceChildren();
    const header = el(p, "div", null, "row");
    btn(header, "Home", back, Folder);
    if (path)
      btn(
        header,
        "Up",
        () => browse(path.split("/").slice(0, -1).join("/")),
        ArrowUp,
      );
    btn(header, "Refresh", () => browse(path), RefreshCw);
    el(p, "h2", "/mnt/drive/" + path);
    const info = el(p, "p", "Reading disk…");
    try {
      const rows = await request("drive", ["list", path]);
      if (!info.isConnected) return;
      info.textContent = rows.length
        ? "Copy a file to home to edit it. Existing files stay untouched." +
          (rows.length === 300 ? " Showing the first 300 entries." : "")
        : "Use Archive in Home to copy files here. Linux can also write directly to this disk.";
      for (const [name, folder, size] of rows) {
        const target = path ? path + "/" + name : name;
        const r = el(p, "div", null, "row entry");
        if (folder) btn(r, name, () => browse(target), Folder);
        else {
          el(r, "strong", name);
          el(r, "small", usage(size));
          btn(
            r,
            "Copy to home",
            async () => {
              await request("drive", ["retrieve", target]);
              await save();
              notice("Copied to ~/" + target);
            },
            Download,
          );
        }
      }
    } catch (e) {
      info.textContent = e.message;
    }
  }
}
