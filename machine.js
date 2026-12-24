import { Terminal } from "@xterm/xterm";
import "@xterm/xterm/css/xterm.css";
import { FitAddon } from "@xterm/addon-fit";
export const term = new Terminal({
  fontSize: 14,
  fontFamily: "Consolas, monospace",
  cursorBlink: true,
  theme: { background: "#111820", foreground: "#e5ede9", cursor: "#aff7ca" },
});
const fit = new FitAddon();
term.loadAddon(fit);
export function attach(el) {
  term.open(el);
  new ResizeObserver(() => {
    if (el.clientWidth > 100) fit.fit();
  }).observe(el);
}
const encoder = new TextEncoder();
const db = new Promise((ok, no) => {
  const q = indexedDB.open("vira-home", 1);
  q.onupgradeneeded = () => q.result.createObjectStore("disk");
  q.onsuccess = () => ok(q.result);
  q.onerror = () => no(q.error);
});
export async function disk(value) {
  const tx = (await db).transaction("disk", value ? "readwrite" : "readonly"),
    s = tx.objectStore("disk");
  const req = value ? s.put(value, "home") : s.get("home");
  return new Promise((ok, no) => {
    tx.oncomplete = () => ok(req.result || {});
    tx.onabort = () => no(tx.error);
  });
}
let vm,
  seq = 0,
  line = "",
  pending,
  queue = Promise.resolve(),
  online = false;
let disconnected = "";
export { online, disconnected };
export function request(action, data = null) {
  const task = queue.then(
    () =>
      new Promise((ok, no) => {
        if (disconnected) return no(Error(disconnected));
        const id = ++seq;
        const timer = setTimeout(
          () => {
            pending = null;
            no(Error("Linux timed out. Reload to recover the last save."));
          },
          action === "package" ? 435000 : 60000,
        );
        pending = {
          id,
          done: (err, result) => {
            clearTimeout(timer);
            err ? no(Error(err)) : ok(result);
          },
        };
        vm.serial_send_bytes(
          1,
          encoder.encode(JSON.stringify([id, action, data]) + "\n"),
        );
      }),
  );
  queue = task.catch(() => {});
  return task;
}
let snapshot = {},
  saving = Promise.resolve(),
  replacing = false;
export async function replaceHome(files) {
  replacing = true;
  try {
    await saving.catch(() => {});
    await disk(files);
  } catch (e) {
    replacing = false;
    throw e;
  }
}
export function save(poll = false) {
  const run = async () => {
    if (!online || replacing)
      throw Error(
        disconnected || "Linux is starting or replacing the workspace",
      );
    const [removed, first] = await request("sync");
    if (!first && !removed.length) return poll ? undefined : snapshot;
    const files = Object.assign(Object.create(null), snapshot);
    for (const name of removed) delete files[name];
    let part = first;
    while (part) {
      const [name, mode, offset, chunk] = part;
      if (!offset) files[name] = ["", mode];
      if (files[name][0].length * 3 !== offset * 4)
        throw Error("Transfer interrupted. Retry Save now.");
      files[name][0] += chunk;
      part = await request("next");
    }
    await disk(files);
    snapshot = files;
    await request("commit");
    return files;
  };
  saving = saving.catch(() => {}).then(run);
  return saving;
}
async function restoreHome(files, status) {
  const small = Object.create(null);
  let total = 0;
  for (const [name, [encoded, mode]] of Object.entries(files)) {
    if (encoded.length <= 32768) {
      small[name] = [encoded, mode];
      total += encoded.length;
      if (total >= 32768) {
        await request("restore", small);
        for (const key of Object.keys(small)) delete small[key];
        total = 0;
      }
      continue;
    }
    for (let start = 0; start < encoded.length;) {
      const end = Math.min(start + 32768, encoded.length);
      status(
        "Restoring " +
          name +
          " · " +
          Math.floor((100 * start) / encoded.length) +
          "%",
      );
      const args = [
        name,
        mode,
        (start / 4) * 3,
        encoded.slice(start, end),
        end === encoded.length,
      ];
      let pos;
      try {
        pos = await request("resume", args);
      } catch {
        pos = await request("resume", args);
      }
      start = pos === 0 ? 0 : end;
    }
  }
  if (total || Object.keys(small).length) await request("restore", small);
  await request("baseline");
  snapshot = files;
}
export async function boot(ram, status, options = {}) {
  try {
    await startGuest(ram, status, options);
  } catch (error) {
    disconnected = "Linux failed · " + error.message;
    status(disconnected);
  }
}
async function startGuest(ram, status, options) {
  const files = await disk();
  const file = (name) => ({ url: "/vm/" + name });
  if (options.engine === "Server") {
    // A reload can reach the listener while the previous QEMU is exiting.
    // Kernel console output can precede an early boot failure. Only retry
    // a diskless boot before control traffic. No saved commands, restored files
    // or package requests have reached the guest at that point.
    let socket,
      sent = false;
    const handlers = [];
    function connect(attempt = 0) {
      let opened = false,
        received = false,
        controlStarted = false;
      socket = new WebSocket("ws://" + location.host + "/linux");
      socket.binaryType = "arraybuffer";
      socket.onopen = () => {
        opened = true;
        socket.send(
          JSON.stringify({
            ram,
            drive: options.drive || 0,
            network: options.network,
          }),
        );
      };
      socket.onmessage = (e) => {
        received = true;
        const data = new Uint8Array(e.data);
        if (data[0] === 1) controlStarted = true;
        for (let i = 1; i < data.length; i++) handlers[data[0]](data[i]);
      };
      socket.onclose = (e) => {
        // For a networked launch, retry only an explicit server report that
        // the serial port closed. A lost socket is ambiguous.
        const stopped = e.code === 4011;
        const earlyBoot =
          !sent &&
          !controlStarted &&
          !options.drive &&
          (stopped || (!options.network && [1005, 1006].includes(e.code)));
        if (attempt < 4 && ((!opened && e.code === 1006) || earlyBoot)) {
          status("Connecting to Linux…");
          setTimeout(() => connect(attempt + 1), 300 * (attempt + 1));
          return;
        }
        clearTimeout(timer);
        online = false;
        disconnected =
          e.reason ||
          (received
            ? "Linux server disconnected"
            : "Linux unavailable · check other sessions");
        pending?.done(disconnected);
        pending = null;
        status(disconnected);
      };
    }
    connect();
    vm = {
      serial_send_bytes(i, bytes) {
        sent = true;
        socket.send(new Blob([new Uint8Array([i]), bytes]));
      },
      add_listener(name, fn) {
        handlers[+name[6]] = fn;
      },
    };
  } else {
    if (!window.V86)
      await new Promise((resolve, reject) => {
        const loader = document.createElement("script");
        loader.src = "/vm/libv86.js";
        loader.onload = resolve;
        loader.onerror = () =>
          reject(
            Error(
              "Browser emulator unavailable. Rebuild Orbit or check the connection.",
            ),
          );
        document.head.append(loader);
      });
    vm = new V86({
      wasm_path: "/vm/v86.wasm",
      bios: file("seabios.bin"),
      vga_bios: file("vgabios.bin"),
      bzimage: file("vmlinuz-lts"),
      initrd: file("root.gz"),
      memory_size: ram << 20,
      uart1: true,
      autostart: true,
      disable_keyboard: true,
      disable_mouse: true,
      disable_speaker: true,
      cmdline: "console=ttyS0 quiet random.trust_cpu=on nokaslr",
    });
  }
  const timer = setTimeout(() => status("Slow boot · check Terminal"), 45000);
  term.onData((s) => {
    if (online) vm.serial_send_bytes(0, encoder.encode(s));
  });
  term.onResize(({ rows, cols }) => {
    if (online) request("size", [rows, cols]).catch((e) => status(e.message));
  });
  let bytes = [];
  vm.add_listener("serial0-output-byte", (b) => {
    if (!bytes.length)
      setTimeout(() => {
        term.write(new Uint8Array(bytes));
        bytes = [];
      }, 12);
    bytes.push(b);
  });
  vm.add_listener("serial1-output-byte", async (b) => {
    if (b !== 10) {
      line += String.fromCharCode(b);
      return;
    }
    const msg = line.trim();
    line = "";
    try {
      if (msg === "READY") {
        await request("limit", options.capacity || 4);
        await restoreHome(files, status);
        await request("size", [term.rows, term.cols]);
        clearTimeout(timer);
        if (disconnected) return;
        online = true;
        status("Linux online");
        setInterval(() => {
          if (online && !pending && !replacing)
            save(true)
              .then(() => status("Linux online"))
              .catch((e) => status(e.message));
        }, 4000);
      } else {
        const [id, err, result] = JSON.parse(msg);
        if (pending?.id === id) {
          pending.done(err, result);
          pending = null;
        }
      }
    } catch (e) {
      if (!online) {
        clearTimeout(timer);
        disconnected ||= "Linux setup failed · " + e.message;
      }
      status(disconnected || e.message);
    }
  });
}
