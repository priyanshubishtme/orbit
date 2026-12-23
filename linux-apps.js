import { request, online } from "./machine.js";
const programs = {
  xcalc: "Graphical calculator",
  xclock: "Analog clock",
  xterm: "X terminal",
  links: "Text browser",
  nano: "Terminal editor",
  tree: "Directory viewer",
  jq: "JSON processor",
  sqlite: "SQLite database",
  curl: "HTTP client",
};
const graphical = (name) => ["xcalc", "xclock", "xterm"].includes(name);
export function linuxApps({
  el,
  btn,
  windows,
  launch,
  live,
  state,
  persist,
  notice,
}) {
  const installed = new Set();
  const wanted = new Set(
    (state.packages || []).filter((n) => Object.hasOwn(programs, n)),
  );
  const enabled = live.engine === "Server" && live.network;
  const rows = new Map();
  const jobs = new Map();
  function draw(name) {
    const r = rows.get(name);
    if (!r?.isConnected) return;
    r.replaceChildren();
    el(r, "strong", name + " · " + programs[name]);
    if (graphical(name) && live.ram < 1024)
      return el(r, "small", "Select 1024 MiB RAM or more and reboot.");
    if (jobs.has(name)) return el(r, "output", "Working in Alpine…");
    if (installed.has(name) && graphical(name))
      btn(
        r,
        "Open",
        () => {
          const p = launch("Display");
          if (p) show(p, name);
        },
        null,
        "primary",
      );
    if (installed.has(name) && !graphical(name))
      el(r, "small", "Terminal · " + (name === "sqlite" ? "sqlite3" : name));
    btn(r, installed.has(name) ? "Uninstall" : "Download", () =>
      change(name, !installed.has(name)),
    );
    if (!installed.has(name) && wanted.has(name))
      btn(r, "Forget", () => {
        wanted.delete(name);
        save();
        draw(name);
      });
  }
  function save() {
    state.packages = [...wanted];
    persist();
  }
  async function change(name, add) {
    if (jobs.has(name)) return;
    jobs.set(name, true);
    draw(name);
    let failure;
    try {
      const [code, msg] = await request("package", [add ? "add" : "del", name]);
      if (code) throw Error(msg);
      for (const set of [wanted, installed])
        add ? set.add(name) : set.delete(name);
      save();
    } catch (e) {
      failure = e.message;
      notice(name + " · download or removal failed");
    } finally {
      jobs.delete(name);
      draw(name);
      if (failure && rows.get(name)?.isConnected)
        el(rows.get(name), "pre", failure);
    }
  }
  async function resume() {
    if (!enabled) return;
    for (const name of [...wanted])
      if (wanted.has(name) && (!graphical(name) || live.ram >= 1024))
        await change(name, true);
  }
  function store(p) {
    if (!enabled)
      return el(
        p,
        "p",
        "Choose Server, enable Internet access and reboot to install Linux packages.",
      );
    if (!online) return el(p, "p", "Reopen Store once Linux is online.");
    el(
      p,
      "p",
      "Saved selections download each networked boot. The first graphical app installs a shared X display. Allow several minutes.",
    );
    for (const [name] of Object.entries(programs)) {
      if (name === "xcalc" || name === "links")
        el(p, "h3", name === "links" ? "Command line" : "Linux windows");
      rows.set(name, el(p, "div", null, "row entry"));
      draw(name);
    }
  }
  function display(p) {
    el(p, "h2", "Linux display");
    el(
      p,
      "p",
      "Open a graphical app from Store. One X program runs at a time.",
    );
    btn(p, "App Store", () => launch("Store"));
    windows.get("Display").controller.signal.addEventListener("abort", () => {
      if (online) request("display", ["close"]).catch(() => {});
    });
  }
  async function show(p, name) {
    p.replaceChildren();
    const header = el(p, "div", null, "row");
    el(header, "strong", name + " · X11");
    const status = el(header, "small", "Starting…");
    const c = el(p, "canvas");
    c.width = 680;
    c.height = 420;
    c.tabIndex = 0;
    c.style.cssText =
      "width:100%;max-width:680px;background:#101321;display:block;margin:12px auto";
    c.setAttribute("aria-label", name + " guest display");
    el(
      p,
      "small",
      "Click inside to focus. Opening another Linux window replaces this session.",
    );
    const ctx = c.getContext("2d");
    const send = (...args) => request("display", args);
    const events = [];
    const input = (...args) => {
      if (events.length < 80) events.push(args);
    };
    c.onmousedown = (e) => {
      c.focus();
      const r = c.getBoundingClientRect();
      input(
        "click",
        Math.floor((e.offsetX * 680) / r.width),
        Math.floor((e.offsetY * 420) / r.height),
        e.button + 1,
      );
    };
    c.oncontextmenu = (e) => e.preventDefault();
    c.onkeydown = (e) => {
      if (e.key === "Tab" && e.shiftKey) return;
      e.preventDefault();
      e.stopPropagation();
      const key =
        {
          Enter: "Return",
          Backspace: "BackSpace",
          ArrowUp: "Up",
          ArrowDown: "Down",
          ArrowLeft: "Left",
          ArrowRight: "Right",
        }[e.key] || e.key;
      input("key", e.ctrlKey ? "ctrl+" + key : key);
    };
    try {
      await send("open", name);
      status.textContent = "Connected";
      c.focus();
      while (c.isConnected) {
        if (c.offsetWidth && !document.hidden) {
          while (events.length && c.isConnected) await send(...events.shift());
          if (!c.isConnected) return;
          const data = await send("frame");
          if (data) {
            const bytes = Uint8Array.from(atob(data), (v) => v.charCodeAt(0));
            const stream = new Blob([bytes])
              .stream()
              .pipeThrough(new DecompressionStream("deflate"));
            const a = new Uint8ClampedArray(
              await new Response(stream).arrayBuffer(),
            );
            for (let i = 0; i < a.length; i += 4) {
              const b = a[i];
              a[i] = a[i + 2];
              a[i + 2] = b;
              a[i + 3] = 255;
            }
            ctx.putImageData(new ImageData(a, 680, 420), 0, 0);
            c.dataset.rendered = "true";
          }
        }
        await new Promise((r) => setTimeout(r, 180));
      }
    } catch (e) {
      status.textContent = e.message;
    }
  }
  return { display, store, resume, enabled };
}
