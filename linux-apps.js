import {
  createElement,
  Calculator,
  Clock,
  Terminal,
  Search,
  Package,
  Boxes,
  ChartNoAxesCombined,
  CodeXml,
  SquarePen,
  Image,
  Download,
  Power,
  Database,
} from "lucide";
import "./shop.css";
import { packageImport } from "./package-import.js";
import { compatibility } from "./compatibility.js";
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
  reboot,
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
  const imported = new Set();
  const lock = { busy: false };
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
    p?.launchX11?.(name);
  }
  async function change(name, add, archive = false) {
    if (!valid(name) || builtins.includes(name))
      throw Error("Choose an Alpine package name");
    if (
      jobs.has(name) ||
      (!live.network && !archive && !imported.has(name)) ||
      !online
    )
      return false;
    jobs.add(name);
    failures.delete(name);
    refresh();
    try {
      const [code, msg] = await request("package", [
        archive ? "import" : add ? "add" : "del",
        name,
      ]);
      if (code) throw Error(msg || "Alpine rejected the package");
      if (add) {
        installed.add(name);
        (archive ? imported : wanted).add(name);
      } else {
        installed.delete(name);
        wanted.delete(name);
        imported.delete(name);
      }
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
      return true;
    } catch (e) {
      failures.set(name, e.message);
      notice("Alpine could not complete the request for " + name);
      return false;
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
    const banner = el(p, "div", null, "linux-banner");
    const info = el(banner, "div");
    el(info, "small", "ALPINE LINUX   /   x86-64");
    const intro = el(info, "h2", "Find a Linux app");
    const guidance = el(p, "details", null, "compat-guide");
    el(guidance, "summary", "What can run here?");
    el(
      guidance,
      "p",
      "Orbit runs Alpine Linux x86-64 packages inside its server guest. The Tested label means an app was exercised in Orbit. Other search results have not been verified and may not launch.",
    );
    el(
      guidance,
      "p",
      "Windows .exe files, Android APKs, packages for another Linux architecture or distribution, and programs needing hardware acceleration or background services are not supported by this Linux store. Android has a separate emulator option.",
    );
    el(
      guidance,
      "p",
      "X11 apps need a server guest with at least 1024 MiB. Internet access is required to download packages. Save your work before rebooting.",
    );
    const badge = el(banner, "span");
    badge.append(createElement(Boxes));
    const gallery = el(p, "div", null, "linux-grid");
    for (const name of builtins) {
      const b = btn(gallery, programs[name], () => open(name));
      b.prepend(
        createElement(
          { xterm: Terminal, xclock: Clock, xcalc: Calculator }[name],
        ),
      );
      el(b, "small", name + "  ·  Built in");
      b.disabled = !online;
    }
    const status = el(p, "p");
    const form = el(p, "div", null, "row package-query");
    const query = el(form, "input");
    query.placeholder = "Find a package or describe a tool";
    query.type = "search";
    query.maxLength = 80;
    query.setAttribute("aria-label", "Alpine package");
    const updateImport = packageImport({
      el,
      btn,
      panel: p,
      live,
      installed,
      wanted,
      change,
      lock,
    });
    const suggestions = el(p, "div", null, "package-suggest");
    const result = el(p, "div", null, "package-results");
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
      generation++;
      result.replaceChildren();
      await change(name, true);
    };
    let generation = 0,
      debounce;
    async function lookup() {
      clearTimeout(debounce);
      const id = ++generation;
      const text = query.value.trim();
      result.textContent = text ? "Looking through Alpine…" : "";
      try {
        const res = await fetch("/catalog?q=" + encodeURIComponent(text));
        if (!res.ok) throw Error();
        const { total, count, rows } = await res.json();
        if (id !== generation) return;
        intro.textContent = total.toLocaleString() + " packages";
        result.replaceChildren();
        if (!text) return;
        el(
          result,
          "small",
          count
            ? "Showing " + rows.length + " of " + count + " matches"
            : "No packages found. Try a shorter name.",
        );
        for (const [name, desc, version, bytes, repo] of rows) {
          const r = el(result, "div", null, "row entry");
          const cover = el(r, "div", null, "pkg-art");
          cover.append(createElement(Package));
          const body = el(r, "div");
          el(body, "strong", name + "-" + version);
          el(body, "span", desc);
          const compat = compatibility(name);
          const label = el(
            body,
            "small",
            compat.label,
            "compat-label " + compat.level,
          );
          label.title = compat.detail;
          label.setAttribute("aria-label", compat.label + ". " + compat.detail);
          el(
            body,
            "small",
            repo +
              " · " +
              Math.ceil(bytes / 1024).toLocaleString() +
              " KiB before dependencies",
          );
          if (installed.has(name)) el(r, "small", "Installed");
          else if (!live.network) btn(r, "Enable downloads", enable, Power);
          else {
            const b = btn(r, "Install", () => install(name), Download);
            b.disabled = !online || jobs.has(name);
          }
        }
      } catch {
        if (id !== generation || !text) return;
        if (!online || !live.network) {
          result.textContent =
            "Offline catalog unavailable. Run npm run catalog and reopen Store.";
          return;
        }
        const rows = await request("search", term());
        if (id !== generation) return;
        result.replaceChildren();
        for (const line of rows) {
          const name = line.match(
            /^([a-z0-9][a-z0-9.+_-]*)-[0-9][^ ]*-r\d+\b/,
          )?.[1];
          if (!name) continue;
          const r = el(result, "div", null, "row entry");
          el(r, "span", line);
          if (!installed.has(name)) btn(r, "Install", () => install(name));
        }
        if (!result.childElementCount)
          result.textContent = "No matching packages.";
      }
    }
    async function enable() {
      if (
        !confirm(
          "Reboot with internet and local network access for Linux? Orbit will reopen the store. Choose Install after the reboot.",
        )
      )
        return;
      await reboot(query.value.trim());
    }
    const search = btn(form, "Search", lookup, Search, "primary");
    const byName = btn(form, "Install by name", () => install(term()));
    if (!live.network) btn(form, "Turn on downloads", enable, Power);
    p.searchLinux = (text) => {
      query.value = text;
      search.click();
      query.focus();
    };
    query.oninput = () => {
      clearTimeout(debounce);
      generation++;
      result.replaceChildren();
      debounce = setTimeout(() => search.click(), 330);
    };
    for (const [name, key, icon] of [
      ["Data science", "py3-numpy", ChartNoAxesCombined],
      ["Databases", "sqlite", Database],
      ["Editors", "editor", SquarePen],
      ["Graphics", "image viewer", Image],
      ["Development", "git", CodeXml],
      ["X11", "xeyes", Boxes],
    ]) {
      btn(
        suggestions,
        name,
        () => {
          query.value = key;
          search.click();
        },
        icon,
      );
    }
    if (p.closest("#Store") && sessionStorage.orbitPackage) {
      query.value = sessionStorage.orbitPackage;
      sessionStorage.removeItem("orbitPackage");
    }
    search.click();
    query.onkeydown = (e) => {
      if (e.key === "Enter") search.click();
    };
    p.redrawPackages = () => {
      if (!list.isConnected) return;
      updateImport();
      for (const b of gallery.children) b.disabled = !online;
      status.textContent = !online
        ? "Starting the Linux guest…"
        : live.network
          ? "Search official Alpine packages. Selections reinstall on networked boots. Some apps require more memory, services or graphics support."
          : "Built-in windows work offline. Enable Internet access in Settings and reboot for more packages.";
      byName.hidden = !live.network;
      byName.disabled = !online;
      list.replaceChildren();
      if (!live.network)
        btn(list, "Open Settings", () => launch("Settings")?.system?.());
      const names = new Set([
        ...imported,
        ...wanted,
        ...jobs,
        ...failures.keys(),
        ...Object.keys(programs).filter((n) => !builtins.includes(n)),
      ]);
      for (const name of names) {
        if (
          !live.network &&
          !wanted.has(name) &&
          !imported.has(name) &&
          !failures.has(name) &&
          !jobs.has(name)
        )
          continue;
        const r = el(list, "div", null, "row entry");
        el(
          r,
          "strong",
          name +
            " · " +
            (Object.hasOwn(programs, name) ? programs[name] : "Alpine"),
        );
        if (imported.has(name)) el(r, "small", "File · this boot");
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
        if (online && (live.network || imported.has(name)))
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
  function display(p) {
    const tabs = el(p, "div", null, "row x-sessions");
    const library = el(p, "div");
    const sessions = new Map();
    const limit = live.ram >= 1536 ? 3 : 2;
    function select(id) {
      library.hidden = id !== 0;
      back.setAttribute("aria-pressed", String(!id));
      for (const [slot, session] of sessions) {
        session.pane.hidden = slot !== id;
        session.tab.setAttribute("aria-pressed", String(slot === id));
        if (slot === id)
          session.pane.querySelector("canvas")?.focus({ preventScroll: true });
      }
      p.scrollTop = 0;
    }
    const back = btn(tabs, "Apps", () => select(0), Boxes);
    const row = el(library, "div", null, "row");
    el(row, "h1", "Linux Store");
    const size = el(row, "select");
    size.ariaLabel = "New display size";
    const dimensions = {
      compact: [680, 420],
      wide: [1024, 640],
      large: [1280, 720],
    };
    for (const [key, dims] of Object.entries(dimensions))
      el(size, "option", dims.join(" × ")).value = key;
    el(
      library,
      "small",
      "Keep up to " +
        limit +
        " apps open. Choose a size before launching. Closing this window ends all sessions.",
    );
    packages(library);
    p.redrawPackages = library.redrawPackages;
    p.searchLinux = (text) => {
      select(0);
      library.searchLinux(text);
    };
    p.linuxSessions = () =>
      Array.from(sessions, ([id, item]) => [id, item.name]);
    p.switchLinux = (id) => {
      if (!sessions.has(id))
        throw Error("Use “List Linux apps” to check open sessions.");
      select(id);
    };
    p.launchX11 = (name) => {
      if (!enabled || !online)
        return notice("Start the Linux server with at least 1 GB of RAM.");
      const slot = [1, 2, 3].find((i) => !sessions.has(i));
      if (!slot || sessions.size >= limit)
        return notice("End a Linux session to free a display.");
      const pane = el(p, "div");
      const tab = btn(tabs, slot + " · " + name, () => select(slot));
      const end = async () => {
        if (
          !confirm(
            "End " + name + "? Unsaved changes in this Linux app will be lost.",
          )
        )
          return;
        pane.remove();
        tab.remove();
        sessions.delete(slot);
        select([...sessions.keys()].at(-1) || 0);
        if (online) await request("display", [slot, "close"]);
      };
      sessions.set(slot, { pane, tab, name });
      select(slot);
      show(pane, name, slot, size.value, dimensions[size.value], end);
    };
    select(0);
    windows.get("Display").controller.signal.addEventListener("abort", () => {
      if (online && sessions.size)
        request("display", ["close"]).catch(() => {});
    });
  }

  async function show(p, name, slot, size, [width, height], end) {
    const header = el(p, "div", null, "row");
    el(header, "strong", name + " · X11");
    const status = el(header, "small", "Starting…");
    const zoom = btn(header, "Actual size", () => {
      const fit = c.classList.toggle("fit");
      zoom.textContent = fit ? "Actual size" : "Fit window";
    });
    btn(header, "End session", end);
    const viewport = el(p, "div", null, "x-viewport");
    const c = el(viewport, "canvas", null, "fit");
    c.width = width;
    c.height = height;
    c.tabIndex = 0;
    c.setAttribute("aria-label", name + " guest display");
    el(
      p,
      "small",
      "Click to type or drag. Use Shift+Tab to leave the display.",
    );
    const ctx = c.getContext("2d");
    const send = (...args) => request("display", [slot, ...args]);
    let typing = false;
    const events = [];
    let idle = 0,
      wake;
    const input = (...args) => {
      idle = 0;
      wake?.();
      c.ariaBusy = "true";
      const last = events.at(-1);
      if (args[0] === "mousemove" && last?.[0] === "mousemove")
        return void (events[events.length - 1] = args);
      if (events.length >= 80 && args[0] !== "mouseup")
        return notice("Wait for Linux to finish typing.");
      if (typing && args[0] === "key" && /^[ -~]$/.test(args[1])) {
        if (last?.[0] === "type" && last[1].length < 256) last[1] += args[1];
        else events.push(["type", args[1]]);
      } else events.push(args);
    };
    const pointer = (e, kind, button) => {
      const r = c.getBoundingClientRect();
      const coord = (pixels, total, resolution) =>
        Math.min(
          resolution - 1,
          Math.max(0, Math.floor((pixels * resolution) / total)),
        );
      input(
        kind,
        coord(e.clientX - r.left, r.width, width),
        coord(e.clientY - r.top, r.height, height),
        button,
      );
    };
    c.onwheel = (e) => {
      if (document.activeElement !== c || !e.deltaY || e.ctrlKey) return;
      e.preventDefault();
      pointer(e, "click", e.deltaY < 0 ? 4 : 5);
    };
    let drag;
    c.onpointerdown = (e) => {
      if (drag || e.button > 2) return;
      c.focus();
      c.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, button: e.button + 1 };
      pointer(e, "mousedown", drag.button);
    };
    c.onpointermove = (e) => {
      if (drag?.id === e.pointerId) pointer(e, "mousemove", drag.button);
    };
    c.onpointerup = c.onlostpointercapture = (e) => {
      if (drag?.id !== e.pointerId) return;
      pointer(e, "mouseup", drag.button);
      drag = null;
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
      const features = await send("open", name, size);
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
      status.textContent = "Waiting for the first Linux window…";
      if (c.offsetWidth) c.focus({ preventScroll: true });
      while (c.isConnected) {
        if (c.offsetWidth && !document.hidden) {
          while (
            c.dataset.rendered &&
            events.length &&
            c.isConnected &&
            c.offsetWidth
          )
            await send(...events.shift());
          if (!events.length) c.ariaBusy = "false";
          if (!c.isConnected) return;
          const data = await send("frame");
          idle = data ? 0 : idle + 1;
          if (data) {
            const bytes = Uint8Array.fromBase64
              ? Uint8Array.fromBase64(data)
              : Uint8Array.from(atob(data), (v) => v.charCodeAt(0));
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
            ctx.putImageData(new ImageData(a, width, height), 0, 0);
            if (!c.dataset.rendered) {
              let lit = 0;
              for (let j = 0; j < a.length && lit < 120; j += 4)
                if (a[j] || a[j + 1] || a[j + 2]) lit++;
              if (lit >= 120) {
                c.dataset.rendered = "true";
                status.textContent = "Connected";
              }
            }
          }
        }
        const delay =
          !c.offsetWidth || document.hidden
            ? 700
            : document.body.dataset.efficient === "true" && !events.length
              ? idle >= 3
                ? 1100
                : 420
              : 180;
        await new Promise((resolve) => {
          const handle = setTimeout(
            resolve,
            events.length && c.offsetWidth && !document.hidden ? 0 : delay,
          );
          wake = () => {
            clearTimeout(handle);
            resolve();
          };
        });
        wake = null;
      }
    } catch (e) {
      status.textContent = e.message;
    }
  }
  return { display, store, resume, enabled, shortcuts };
}
