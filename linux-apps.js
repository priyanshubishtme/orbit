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
  const builtins = ["xterm", "xcalc", "xclock"];
  const valid = (name) =>
    typeof name === "string" && /^[a-z0-9][a-z0-9+._-]{0,75}$/.test(name);
  const installed = new Set(builtins);
  const wanted = new Set(
    (state.packages || []).filter((n) => valid(n) && !builtins.includes(n)),
  );
  const enabled = live.engine === "Server" && live.ram !== 512;
  const jobs = new Set();
  const cli = (name) => (name === "sqlite" ? "sqlite3" : name);
  function shortcuts(parent, q) {
    if (!enabled || !online || !q) return;
    for (const name of installed) {
      const builtIn = builtins.includes(name);
      const terminal = !builtIn && Object.hasOwn(programs, name);
      const options = commands.get(name) || [cli(name)];
      if (!builtIn && !terminal && !commands.has(name)) continue;
      for (const cmd of options) {
        const label = cmd + " · " + (programs[name] || name);
        if (!label.toLowerCase().includes(q)) continue;
        if (!terminal) btn(parent, label + " · X11", () => open(cmd));
        if (!builtIn)
          btn(parent, label + " · XTerm", () => open("xterm:" + cmd));
      }
    }
  }
  const commands = new Map();
  const failures = new Map();
  const refresh = () => {
    for (const app of ["Display", "Store"]) {
      const panel = windows.get(app)?.panel;
      panel?.redrawPackages?.();
    }
  };
  function open(name) {
    const p = launch("Display");
    if (p) show(p, name);
  }
  async function change(name, add) {
    if (!valid(name) || builtins.includes(name))
      throw Error("Choose an Alpine package name");
    if (jobs.has(name) || !live.network || !online) return;
    jobs.add(name);
    failures.delete(name);
    refresh();
    try {
      const [code, msg] = await request("package", [add ? "add" : "del", name]);
      if (code) throw Error(msg || "Alpine rejected the package");
      for (const set of [installed, wanted])
        add ? set.add(name) : set.delete(name);
      state.packages = [...wanted];
      persist();
      if (add && !Object.hasOwn(programs, name)) {
        try {
          commands.set(name, await request("commands", name));
        } catch (e) {
          failures.set(
            name,
            "Installed, but command discovery failed: " + e.message,
          );
          notice(name + " installed, but its commands could not be listed.");
        }
      }
      if (!add) commands.delete(name);
    } catch (e) {
      failures.set(name, e.message);
      notice("Alpine could not complete the request for " + name);
    } finally {
      jobs.delete(name);
      refresh();
    }
  }
  async function retryDiscovery(name) {
    if (!online || jobs.has(name) || !installed.has(name)) return;
    jobs.add(name);
    refresh();
    try {
      commands.set(name, await request("commands", name));
      if (
        failures
          .get(name)
          ?.startsWith("Installed, but command discovery failed: ")
      )
        failures.delete(name);
    } catch (e) {
      failures.set(
        name,
        "Installed, but command discovery failed: " + e.message,
      );
    } finally {
      jobs.delete(name);
      refresh();
    }
  }
  function packages(p) {
    const gallery = el(p, "div", null, "linux-grid");
    for (const name of builtins) {
      const b = btn(gallery, programs[name], () => open(name));
      el(b, "small", name + "  ·  Built in");
      b.disabled = !online;
    }
    const status = el(p, "p");
    const form = el(p, "div", null, "row");
    const query = el(form, "input");
    query.placeholder = "Package name, e.g. xeyes";
    query.setAttribute("aria-label", "Alpine package");
    const result = el(p, "div");
    const list = el(p, "div");
    const term = () => {
      const name = query.value.trim().toLowerCase();
      if (!valid(name)) throw Error("Use a name from Alpine main or community");
      return name;
    };
    const install = async (name) => {
      if (!online || !live.network)
        throw Error("Enable guest internet and reboot");
      if (installed.has(name)) return notice("Already installed");
      result.replaceChildren();
      await change(name, true);
    };
    const search = btn(form, "Search", async () => {
      const name = term();
      result.textContent = "Searching Alpine…";
      try {
        const rows = await request("search", name);
        result.replaceChildren();
        const seen = new Set();
        for (const line of rows) {
          const match = line.match(
            /^([a-z0-9][a-z0-9.+_-]*)-[0-9][^\s]*-r\d+\b/,
          );
          if (!match || seen.has(match[1])) continue;
          seen.add(match[1]);
          const r = el(result, "div", null, "row entry");
          el(r, "span", line);
          if (!installed.has(match[1]))
            btn(r, "Install", () => install(match[1]));
        }
        if (!seen.size)
          result.textContent =
            "No matching names. Try a shorter search or install by exact name.";
      } catch (e) {
        result.textContent = e.message;
      }
    });
    btn(form, "Install by name", () => install(term()), null, "primary");
    query.onkeydown = (e) => {
      if (e.key === "Enter") search.click();
    };
    p.redrawPackages = () => {
      if (!list.isConnected) return;
      for (const b of gallery.children) b.disabled = !online;
      status.textContent = !online
        ? "Starting the Linux guest…"
        : live.network
          ? "Search official Alpine packages. Selections reinstall on networked boots. Some apps require more memory, services or graphics support."
          : "Built-in windows work offline. Enable Internet access in Settings and reboot for more packages.";
      form.hidden = !online || !live.network;
      list.replaceChildren();
      if (!live.network)
        btn(list, "Open Settings", () => launch("Settings")?.system?.());
      const names = new Set([
        ...wanted,
        ...jobs,
        ...failures.keys(),
        ...Object.keys(programs).filter((n) => !builtins.includes(n)),
      ]);
      for (const name of names) {
        if (!live.network && !wanted.has(name)) continue;
        const r = el(list, "div", null, "row entry");
        el(
          r,
          "strong",
          name +
            " · " +
            (Object.hasOwn(programs, name) ? programs[name] : "Alpine"),
        );
        if (jobs.has(name)) {
          el(r, "output", "Working in Alpine…");
          continue;
        }
        if (installed.has(name)) {
          if (online && !commands.has(name) && !Object.hasOwn(programs, name))
            btn(r, "Retry command discovery", () => retryDiscovery(name));
          if (commands.get(name)?.length) {
            const pick = el(r, "select");
            pick.setAttribute("aria-label", name + " command");
            for (const command of commands.get(name))
              pick.add(new Option(command, command));
            btn(r, "Open in X11", () => open(pick.value));
            btn(r, "Run in XTerm", () => open("xterm:" + pick.value));
          } else if (Object.hasOwn(programs, name)) {
            el(r, "small", "Terminal · " + cli(name));
            btn(r, "Run in XTerm", () => open("xterm:" + cli(name)));
          } else
            el(
              r,
              "small",
              commands.has(name) ? "No commands found" : "Commands unavailable",
            );
        }
        if (online && live.network)
          btn(r, installed.has(name) ? "Uninstall" : "Download", () =>
            change(name, !installed.has(name)),
          );
        if (wanted.has(name) && !installed.has(name))
          btn(r, "Forget", () => {
            wanted.delete(name);
            state.packages = [...wanted];
            persist();
            refresh();
          });
        if (failures.has(name)) el(r, "pre", failures.get(name));
      }
    };
    p.redrawPackages();
  }
  async function resume() {
    refresh();
    if (!enabled || !live.network) return;
    for (const name of [...wanted])
      if (wanted.has(name)) await change(name, true);
  }
  function store(p) {
    if (!enabled)
      return el(
        p,
        "p",
        "Open the local Linux server for graphical apps and Alpine packages.",
      );
    packages(p);
  }
  function home(p) {
    p.replaceChildren();
    el(p, "h1", "Linux apps");
    packages(p);
  }
  function display(p) {
    home(p);
    windows.get("Display").controller.signal.addEventListener("abort", () => {
      if (online) request("display", ["close"]).catch(() => {});
    });
  }

  async function show(p, name) {
    p.replaceChildren();
    const header = el(p, "div", null, "row");
    btn(header, "← Apps", async () => {
      home(p);
      await request("display", ["close"]);
    });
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
    let typing = false;
    const events = [];
    const input = (...args) => {
      if (events.length >= 80)
        return notice("Wait for Linux to finish typing.");
      const last = events.at(-1);
      if (typing && args[0] === "key" && /^[ -~]$/.test(args[1])) {
        if (last?.[0] === "type" && last[1].length < 256) last[1] += args[1];
        else events.push(["type", args[1]]);
      } else events.push(args);
    };
    c.onwheel = (e) => {
      if (document.activeElement !== c || !e.deltaY || e.ctrlKey) return;
      e.preventDefault();
      const r = c.getBoundingClientRect();
      input(
        "click",
        Math.floor((e.offsetX * 680) / r.width),
        Math.floor((e.offsetY * 420) / r.height),
        e.deltaY < 0 ? 4 : 5,
      );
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
      if (
        (e.key === "Tab" && e.shiftKey) ||
        e.altKey ||
        e.metaKey ||
        ["Control", "Shift"].includes(e.key)
      )
        return;
      e.preventDefault();
      e.stopPropagation();
      const key =
        {
          Enter: "Return",
          Backspace: "BackSpace",
          PageUp: "Prior",
          PageDown: "Next",
          ArrowUp: "Up",
          ArrowDown: "Down",
          ArrowLeft: "Left",
          ArrowRight: "Right",
        }[e.key] || e.key;
      input("key", e.ctrlKey ? "ctrl+" + key.toLowerCase() : key);
    };
    try {
      const features = await send("open", name);
      typing = features?.typing;
      if (!c.isConnected) return;
      if (typing) {
        const actions = el(p, "div", null, "row guest-keys");
        for (const key of ["C", "D", "O", "X", "S", "Q"]) {
          btn(actions, "Ctrl+" + key, () => {
            input("key", "ctrl+" + key.toLowerCase());
            c.focus();
          });
        }
        const form = el(p, "form", null, "row guest-keys");
        const value = el(form, "input");
        value.placeholder = "Send text to the active window";
        value.setAttribute("aria-label", "Text for Linux");
        value.maxLength = 256;
        el(form, "button", "Type text");
        form.onsubmit = (e) => {
          e.preventDefault();
          if (!/^[ -~]{1,256}$/.test(value.value))
            return notice("Enter printable ASCII text.");
          if (events.length >= 80)
            return notice("Wait for Linux to finish typing.");
          input("type", value.value);
          value.value = "";
          c.focus();
        };
      }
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
  return { display, store, resume, enabled, shortcuts };
}
