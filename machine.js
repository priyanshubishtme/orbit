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
export { online };
export function request(action, data = null) {
  const task = queue.then(
    () =>
      new Promise((ok, no) => {
        const id = ++seq;
        const timer = setTimeout(
          () => {
            pending = null;
            no(Error("Linux timed out. Reload to recover the last save."));
          },
          action === "package" ? 225000 : 60000,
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
let previous;
export async function save(poll = false) {
  if (!online) throw Error("Linux is starting");
  const files = await request(poll ? "poll" : "save");
  if (!files) return;
  const snapshot = JSON.stringify(files);
  if (previous !== snapshot) {
    await disk(files);
    previous = snapshot;
  }
  return files;
}
export async function boot(ram, status, options = {}) {
  const files = await disk();
  const file = (name) => ({ url: "/vm/" + name });
  if (options.engine === "Server") {
    const socket = new WebSocket("ws://" + location.host + "/linux");
    socket.binaryType = "arraybuffer";
    const handlers = [];
    socket.onopen = () =>
      socket.send(
        JSON.stringify({
          ram,
          drive: options.drive || 0,
          network: options.network,
        }),
      );
    socket.onmessage = (e) => {
      const data = new Uint8Array(e.data);
      for (let i = 1; i < data.length; i++) handlers[data[0]](data[i]);
    };
    socket.onclose = (e) => {
      clearTimeout(timer);
      online = false;
      status(e.reason || "Server unavailable · check Settings");
    };
    vm = {
      serial_send_bytes(i, bytes) {
        socket.send(new Blob([new Uint8Array([i]), bytes]));
      },
      add_listener(name, fn) {
        handlers[+name[6]] = fn;
      },
    };
  } else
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
        await request("restore", files);
        await request("size", [term.rows, term.cols]);
        clearTimeout(timer);
        online = true;
        status("Linux online");
        setInterval(() => {
          if (online && !pending)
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
      status(e.message);
    }
  });
}
