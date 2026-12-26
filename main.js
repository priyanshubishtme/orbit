import { overview } from "./overview.js";
import { contextMenu } from "./context-menu.js";
import { studyRoom } from "./study-room.js";
import { fileView, codeSurface } from "./workspace.js";
import { monitor, fileDrive } from "./system.js";
import { FileText, Archive, Layers, ChartColumn } from "lucide";
import { validApps, runApp } from "./my-apps.js";
import { desktopBridge } from "./native-browser.js";
import { store } from "./store.js";
import { memoryReport } from "./commands.js";
import { contents, guide, preview } from "./guide.js";
import { linuxApps } from "./linux-apps.js";
import "./style.css";
import "./desktop.css";
import { study } from "./study.js";
import {
  Globe,
  Search,
  Palette,
  Volume2,
  RefreshCw,
  Database,
  Monitor,
  NotebookPen,
  AudioLines,
  Sparkles,
  Film,
  PencilRuler,
  Keyboard,
} from "lucide";
import { personal } from "./personal.js";
import {
  BookOpen,
  UserRound,
  Folder,
  SquareTerminal,
  Settings,
  CodeXml,
  Store,
  LayoutGrid,
  Minus,
  Maximize2,
  PanelLeft,
  PanelRight,
  X,
  Calculator,
  Timer,
  ListChecks,
  createElement,
  ChevronLeft,
  ChevronRight,
  Check,
} from "lucide";
import {
  attach,
  term,
  boot,
  request,
  save,
  replaceHome,
  online,
  disconnected,
} from "./machine.js";
import { tracks, lessons, reading } from "./courses.js";
import { background, looks } from "./appearance.js";
import { appIcon } from "./art.js";
import "./workstation.css";
import "./concentration.css";
import { tour } from "./tour.js";
import { companion } from "./companion.js";
const $ = (s) => document.querySelector(s);
const hostServer =
  location.hostname === "127.0.0.1" &&
  (
    await fetch("/vm/server.json")
      .then((r) => r.json())
      .catch(() => null)
  )?.available;
if (navigator.locks) {
  const acquired = await new Promise((resolve) => {
    navigator.locks.request(
      "orbit-workspace",
      { ifAvailable: true },
      (lock) => {
        resolve(Boolean(lock));
        if (lock) return new Promise(() => {});
      },
    );
  });
  if (!acquired) {
    document.body.replaceChildren();
    const panel = document.createElement("article");
    panel.style.cssText =
      "margin:10vh auto;padding:2rem;background:white;color:#222;max-width:440px;border-radius:20px";
    panel.textContent =
      "Orbit is open in another tab. Close it before opening this workspace.";
    const retry = document.createElement("button");
    retry.textContent = "Try again";
    retry.onclick = () => location.reload();
    panel.append(retry);
    document.body.append(panel);
    await new Promise(() => {});
  }
}
const prefs = JSON.parse(localStorage.vira || "{}");
const state = Object.assign(
  {
    name: "Student",
    day: 1,
    completed: [],
    apps: [],
    theme: "Light",
    wall: "Night",
    size: 15,
    engine: hostServer ? "Server" : "Browser",
    ram: hostServer ? 1024 : 256,
    capacity: hostServer ? 16 : 4,
    drive: 0,
    network: false,
    key: "Ctrl + K",
    sound: true,
    data: {},
  },
  prefs,
);
const memory = {
  Browser: [192, 256, 384, 512],
  Server: [512, 1024, 1536, 2048, 4096],
};
if (!hostServer || state.engine !== "Server") state.engine = "Browser";
if (!memory[state.engine].includes(state.ram))
  state.ram = state.engine === "Server" ? 1024 : 256;
const live = { ...state, network: state.engine === "Server" && state.network };
const persist = () => (localStorage.vira = JSON.stringify(state));
function el(parent, tag, text, cls) {
  const x = document.createElement(tag);
  if (text != null) x.textContent = text;
  if (cls) x.className = cls;
  parent.append(x);
  return x;
}
function btn(p, label, fn, icon, cls) {
  const b = el(p, "button", label, cls);
  if (icon) b.prepend(createElement(icon));
  b.onclick = async () => {
    try {
      await fn();
    } catch (e) {
      notice(e.message);
    }
  };
  return b;
}
let timer;
function notice(msg) {
  clearTimeout(timer);
  $("#toast").hidden = false;
  $("#toast").textContent = msg;
  timer = setTimeout(() => ($("#toast").hidden = true), 5000);
}
function paint() {
  document.body.className = state.theme;
  document.documentElement.style.fontSize = state.size + "px";
  $("#user").textContent = state.name;
  document.body.dataset.wall = state.wall;
  $("aside input").placeholder = "Find apps or lessons    ·    " + state.key;
  background(state.wall);
  persist();
}
paint();
function tick() {
  $("time").textContent = new Date().toLocaleString([], {
    hour12: !!state.twelve,
    weekday: "short",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
tick();
setInterval(tick, 10000);
const icons = {
  Display: Monitor,
  Academy: BookOpen,
  Terminal: SquareTerminal,
  Files: Folder,
  Editor: CodeXml,
  Store,
  Settings,
  Me: UserRound,
  Notes: NotebookPen,
  Browser: Globe,
  Player: Film,
  Assistant: Sparkles,
  Soundscape: AudioLines,
  Sketch: PencilRuler,
  Keys: Keyboard,
  Calculator,
  Focus: Timer,
  Board: ListChecks,
  Flashcards: Layers,
  DataLab: ChartColumn,
  Documents: FileText,
  "Study room": Timer,
};
if (!validApps(state.myApps, icons)) state.myApps = [];
const websiteApps = () => state.myApps?.filter((a) => a.url) || [];
const packs = import.meta.glob(
  "./apps/{Calculator,Focus,Board,Sketch,Soundscape,Keys,Flashcards,DataLab,Documents}.js",
);
const windows = new Map();
const names = () => [
  ...Object.keys(icons)
    .slice(1, 12)
    .filter((n) => n !== "Assistant" || hostServer),
  ...(linux.enabled ? ["Display"] : []),
  "Study room",
  ...state.apps,
  ...(state.myApps || []).filter((a) => a.file).map((a) => a.name),
];
const tools = {
  state,
  icons,
  edit,
  async reboot(query) {
    if (!online) throw Error("Wait for Linux to finish starting.");
    if (windows.get("Editor")?.panel.dirty)
      throw Error("Save your editor changes first.");
    await save();
    sessionStorage.orbitPackage = query;
    sessionStorage.orbitShop = "1";
    state.network = true;
    state.engine = "Server";
    persist();
    location.reload();
  },
  openSite(url) {
    if (window.orbitDesktop) return me.open(url);
    launch("Browser")?.navigate(url);
  },
  focus,
  el,
  btn,
  launch,
  go,
  persist,
  windows,
  hide,
  snap,
  studySplit,
  notice,
  hostServer,
  async studios(topic) {
    const panel = launch("Academy");
    if (!panel) return;
    const { studios } = await import("./studios.js");
    studios(panel, tools, me, () => academy(panel), topic);
  },
  async project(course) {
    const panel = launch("Academy");
    if (!panel) return;
    const { library } = await import("./library.js");
    const progress = (state.library ??= { done: [], course, last: {} });
    progress.course = course;
    progress.last[course] ??= 0;
    persist();
    library(panel, tools, edit, () => academy(panel), me);
  },
  apps: {
    names,
    websiteApps,
    openSite: (url) => tools.openSite(url),
    lesson: (n) => lessons[n - 1]?.title,
  },
  live,
};
const linux = linuxApps(tools);
const me = personal(tools);
const studyApps = study(tools, me);
if (hostServer) companion(tools, me);
function economical() {
  return (
    state.lowPower ??
    (live.ram <= 512 ||
      navigator.hardwareConcurrency <= 4 ||
      (navigator.deviceMemory && navigator.deviceMemory <= 4) ||
      false)
  );
}
function refreshDesk() {
  const previous = document.body.dataset.efficient;
  document.body.dataset.efficient = String(economical());
  if (previous !== document.body.dataset.efficient) background(state.wall);
  term.options.cursorBlink = !economical();
  const mascot = document.querySelector(".summon");
  if (mascot) mascot.hidden = !!state.quiet;
  document.querySelector(".clock").hidden = !!state.hideClock;
}
refreshDesk();
const walkthrough = tour(tools);
overview(tools, me, economical, refreshDesk);
contextMenu({ launch, windows, hide });
const chip = $("#status");
chip.title = "View Linux resources";
chip.role = "button";
chip.tabIndex = 0;
chip.onclick = () => launch("Settings")?.system();
chip.onkeydown = (e) => {
  if (["Enter", " "].includes(e.key)) chip.click();
};
if (window.orbitDesktop)
  desktopBridge({ ...tools, me, save, online: () => online });
let z = 1,
  current;
function focus(w) {
  current?.classList.remove("active");
  current = w;
  w.hidden = false;
  w.classList.add("active");
  w.style.zIndex = ++z;
  if (w.id === "Assistant") w.panel?.refreshGuide?.();
  if (w.id === "Terminal" && term.element) term.focus();
  dock();
}
function hide(w, close) {
  w.hidden = true;
  w.panel?.suspend?.();
  if (close && w.id !== "Terminal" && w.id !== "Editor") {
    w.controller.abort();
    windows.delete(w.id);
    w.remove();
  }
  dock();
}
function snap(w, side) {
  w.classList.remove("full");
  if (side) w.dataset.snap = side;
  else delete w.dataset.snap;
  for (const control of w.querySelectorAll(".bar [data-side]"))
    control.setAttribute("aria-pressed", String(control.dataset.side === side));
}
function studySplit(source) {
  const w = windows.get(source);
  const notes = launch("Notes");
  if (!notes) return;
  if (innerWidth >= 820) {
    snap(w, "left");
    snap(windows.get("Notes"), "right");
  }
  notes.querySelector("textarea")?.focus();
}
function launch(name) {
  $("aside").hidden = true;
  if (name === "Assistant" && !hostServer) return;
  if (!me.allowed(name)) {
    notice("Unavailable during focus or past your daily limit");
    return;
  }
  if (windows.has(name)) {
    const w = windows.get(name);
    focus(w);
    return w.panel;
  }
  const w = el($("main"), "section", null, "window");
  w.id = name;
  w.setAttribute("aria-label", name);
  w.setAttribute("role", "region");
  w.controller = new AbortController();
  windows.set(name, w);
  const bar = el(w, "div", null, "bar");
  bar.append(appIcon(name));
  el(bar, "b", name);
  function toggle() {
    if (w.dataset.snap) snap(w);
    w.classList.toggle("full");
  }
  for (const [side, icon] of [
    ["left", PanelLeft],
    ["right", PanelRight],
  ]) {
    const button = btn(
      bar,
      "",
      () => snap(w, w.dataset.snap === side ? null : side),
      icon,
      "snap-button",
    );
    button.title = "Snap " + side;
    button.setAttribute("aria-label", button.title);
    button.dataset.side = side;
    button.setAttribute("aria-pressed", "false");
  }
  for (const [label, icon, fn] of [
    ["Minimize", Minus, () => hide(w)],
    ["Maximize or restore", Maximize2, toggle],
    ["Close", X, () => hide(w, true)],
  ]) {
    btn(bar, "", fn, icon).title = label;
  }
  w.onpointerdown = () => focus(w);
  bar.ondblclick = (e) => {
    if (!e.target.closest("button")) toggle();
  };
  bar.onpointerdown = (e) => {
    if (e.target.closest("button") || w.classList.contains("full")) return;
    if (w.dataset.snap) {
      const fraction = (e.clientX - w.offsetLeft) / w.offsetWidth;
      snap(w);
      w.style.left =
        Math.min(
          innerWidth - w.offsetWidth,
          Math.max(0, e.clientX - fraction * w.offsetWidth),
        ) + "px";
      w.style.top = "0px";
    }
    const dx = e.clientX - w.offsetLeft,
      dy = e.clientY - w.offsetTop;
    bar.setPointerCapture(e.pointerId);
    bar.onpointermove = (e) => {
      w.style.left =
        Math.max(0, Math.min(innerWidth - w.offsetWidth, e.clientX - dx)) +
        "px";
      w.style.top =
        Math.max(0, Math.min($("main").clientHeight - 50, e.clientY - dy)) +
        "px";
    };
    bar.onlostpointercapture = () => (bar.onpointermove = null);
  };
  const p = (w.panel = el(w, "div", null, "panel"));
  focus(w);
  const actions = {
    Terminal: () => {
      p.classList.add("terminalPanel");
      p.append(terminalNotice, hiddenTerminal);
      hiddenTerminal.className = "mounted";
      term.focus();
    },
    Display: linux.display,
    Academy: academy,
    Me: me.me,
    "Study room": (panel) => studyRoom(panel, tools, me),
    ...studyApps,
    Files: files,
    Editor: editor,
    Settings: settings,
    Store: (panel) => store(panel, tools, { me, linux, packs, dock }),
  };
  const mine = state.myApps?.find((a) => a.name === name && a.file);
  if (mine) runApp(p, mine, tools).catch((e) => notice(e.message));
  else if (actions[name])
    Promise.resolve(actions[name](p)).catch((e) => notice(e.message));
  else
    packs["./apps/" + name + ".js"]()
      .then((m) =>
        m.default(p, {
          el,
          btn,
          initial: state.data[name],
          daily: me,
          store: (v) => {
            state.data[name] = v;
            persist();
          },
          signal: w.controller.signal,
          toast: notice,
        }),
      )
      .catch((e) => notice(e.message));
  return p;
}
function dock() {
  $("#dock-tip").hidden = true;
  const nav = $("nav");
  nav.replaceChildren();
  for (const name of ["Launcher", ...names()]) {
    const w = windows.get(name);
    const b = btn(
      nav,
      "",
      () =>
        name === "Launcher"
          ? search()
          : w && w === current && !w.hidden
            ? hide(w)
            : launch(name),
      null,
      w && !w.hidden ? "running" : "",
    );
    b.append(appIcon(name));
    b.setAttribute("aria-label", name);
    b.title = name;
    b.onpointerenter = b.onfocus = () => {
      const rect = b.getBoundingClientRect();
      const tip = $("#dock-tip");
      tip.textContent = name === "Display" ? "Linux apps" : name;
      tip.style.left =
        Math.max(56, Math.min(innerWidth - 56, rect.left + rect.width / 2)) +
        "px";
      tip.hidden = false;
    };
    b.onpointerleave = b.onblur = () => ($("#dock-tip").hidden = true);
    b.dataset.name = name;
  }
}
function results() {
  const q = $("aside input").value.toLowerCase(),
    list = $("aside section");
  list.replaceChildren();
  if (window.orbitDesktop && q) {
    for (const [name, url, icon] of [
      ["YouTube", "https://www.youtube.com/", Film],
      ["Google", "https://www.google.com/", Globe],
      ["Wikipedia", "https://en.wikipedia.org/", BookOpen],
    ])
      if (name.toLowerCase().includes(q))
        btn(list, name, () => me.open(url), icon);
  }
  for (const name of names())
    if (
      (
        name +
        " " +
        ({
          Display: "linux apps x11 alpine",
          Player: "youtube videos music",
          Me: "my day tasks to-do focus",
          Browser: "internet web",
          Store: "app store install download packages",
          Assistant: "personal ai local",
        }[name] || "")
      )
        .toLowerCase()
        .includes(q)
    )
      btn(list, name, () => launch(name)).prepend(appIcon(name));
  for (const app of websiteApps())
    if (app.name.toLowerCase().includes(q))
      btn(
        list,
        app.name + " · " + new URL(app.url).hostname,
        () => tools.openSite(app.url),
        Globe,
      );
  linux.shortcuts(list, q);
  for (const l of lessons)
    if (q && (l.day + " " + l.course + " " + l.title).toLowerCase().includes(q))
      btn(list, l.day + " · " + l.title, () => go(l.day), BookOpen);
  if (!list.children.length) el(list, "p", "No matches");
}
function search() {
  const a = $("aside");
  a.hidden = !a.hidden;
  if (!a.hidden) {
    $("aside input").value = "";
    results();
    $("aside input").focus();
  }
}
$("aside input").oninput = results;
$("aside input").onkeydown = (e) => {
  if (e.key === "Enter") $("aside section button")?.click();
};
const find = btn($("header"), "Search", search, Search, "search-trigger");
$("#user").after(find);
document.onpointerdown = (e) => {
  if (!e.target.closest("aside,nav,.search-trigger")) $("aside").hidden = true;
};
document.onkeydown = (e) => {
  if (e.key === "Escape") $("aside").hidden = true;
  if (e.altKey && e.key === "F6") {
    const active = [...windows.values()].filter((w) => !w.hidden);
    if (active.length) {
      e.preventDefault();
      const w = active[(active.indexOf(current) + 1) % active.length];
      focus(w);
      w.querySelector(".bar [title=Minimize]").focus();
    }
  }
  if (e.ctrlKey && e.key.toLowerCase() === state.key.at(-1).toLowerCase()) {
    e.preventDefault();
    search();
  }
  if (e.ctrlKey && e.key === "s" && current?.id === "Editor") {
    e.preventDefault();
    $("#Editor button.primary").click();
  }
};
function go(day) {
  if (!me.allowed("Academy")) return notice("Academy daily limit reached");
  state.day = day;
  persist();
  const panel = launch("Academy");
  if (panel) academy(panel);
}
function academy(p) {
  p.replaceChildren();
  const l = lessons[state.day - 1];
  const side = contents(p, el, btn, "Lessons and projects");
  btn(
    side,
    "CodeCrafters · 12 projects",
    async () => {
      const { library } = await import("./library.js");
      library(p, tools, edit, () => academy(p), me);
    },
    null,
    "primary",
  );
  btn(
    side,
    "Project paths",
    () => tools.studios(),
    ChartColumn,
    "project-link",
  );
  btn(
    side,
    "Study library",
    async () => {
      const { readingRoom } = await import("./reading-room.js");
      if (p.isConnected)
        readingRoom(p, tools, () => academy(p), studyApps.note);
    },
    BookOpen,
    "project-link",
  );
  el(side, "strong", "90-day path");
  el(side, "small", state.completed.length + " of 90 complete");
  const progress = el(side, "progress");
  progress.max = 90;
  progress.value = state.completed.length;
  for (const t of tracks) {
    const group = el(side, "details");
    group.open = t === l.course;
    el(group, "summary", t);
    for (const a of lessons.filter((a) => a.course === t))
      btn(
        group,
        (state.completed.includes(a.day) ? "✓ " : a.day + "  ") + a.title,
        () => go(a.day),
        null,
        a === l ? "selected" : "",
      );
  }
  const page = el(p, "article");
  const top = el(page, "div", null, "row");
  el(
    top,
    "small",
    "DAY " + String(l.day).padStart(2, "0") + "  /  " + l.course.toUpperCase(),
  );
  const prev = btn(top, "", () => go(l.day - 1), ChevronLeft);
  prev.disabled = l.day === 1;
  prev.title = "Previous lesson";
  const next = btn(top, "", () => go(l.day + 1), ChevronRight);
  next.disabled = l.day === 90;
  next.title = "Next lesson";
  el(page, "h1", l.title);
  guide(page, l, lessons, state, el, btn, go);
  const [heading, lecture, tip] = reading[tracks.indexOf(l.course)];
  const intro = el(page, "details", null, "reading");
  el(intro, "summary", "Read · " + heading);
  el(intro, "p", lecture);
  el(page, "p", l.explanation);
  el(page, "small", "EXAMPLE");
  el(page, "pre", l.example);
  el(page, "small", "YOUR TASK");
  el(page, "p", l.task);
  const hint = el(page, "details");
  el(hint, "summary", "Show a hint");
  el(
    hint,
    "p",
    l.day <= 30
      ? "Try this command in Terminal first: " +
          l.solution.split(" ")[0] +
          ". Save just the script in " +
          l.filename +
          "."
      : "Keep the supplied function signature. The first step uses " +
          l.solution.split("\n")[1].trim().split(/[;(]/)[0] +
          ". Complete earlier imports first.",
  );
  el(hint, "p", tip);
  const deps = [
    ...new Set(
      Array.from(l.solution.matchAll(/from day(\d+) import/g), (m) =>
        Number(m[1]),
      ),
    ),
  ];
  if (deps.length) {
    const req = el(page, "div", null, "row prerequisites");
    el(req, "small", "USES");
    for (const n of deps)
      btn(req, (state.completed.includes(n) ? "✓ " : "") + "Day " + n, () =>
        go(n),
      );
  }
  const row = el(page, "div", null, "row");
  btn(
    row,
    "Edit " + l.filename,
    () => edit(l.filename, l.starter),
    CodeXml,
    "primary",
  );
  const run = btn(
    row,
    "Run tests",
    async () => {
      if (
        windows.get("Editor")?.panel.dirty &&
        $("#Editor input").value === l.filename
      )
        throw Error("Save your changes in Editor first");
      const home = await save();
      if (!Object.hasOwn(home, l.filename)) {
        out.textContent =
          "Choose Edit, write your solution and save " +
          l.filename +
          " before testing.";
        return;
      }
      const missing = deps.filter(
        (n) => !Object.hasOwn(home, lessons[n - 1].filename),
      );
      if (missing.length) {
        out.textContent =
          "Complete and save days " + missing.join(", ") + " first.";
        return;
      }
      run.disabled = true;
      out.textContent = "Running in Linux…";
      try {
        const [code, msg] = await request("test", l.test);
        state.attempts ??= {};
        state.attempts[l.day] = (state.attempts[l.day] || 0) + 1;
        persist();
        out.textContent = code
          ? "Check " + l.filename + " and save before running.\n" + msg
          : "Passed · Day " + l.day;
        if (!code) {
          if (!state.completed.includes(l.day)) {
            state.completed.push(l.day);
            me.passed(l.day);
            persist();
          }
          if (state.sound) {
            const ac = new AudioContext(),
              tone = ac.createOscillator(),
              gain = ac.createGain();
            gain.gain.value = 0.045;
            tone.connect(gain).connect(ac.destination);
            tone.start();
            tone.stop(ac.currentTime + 0.15);
            tone.onended = () => ac.close();
          }
          if (state.day === l.day) academy(p);
        }
      } finally {
        run.disabled = false;
      }
    },
    Check,
  );
  const out = el(
    page,
    "output",
    state.completed.includes(l.day) ? "Passed · Day " + l.day : "",
  );
  if (state.completed.includes(l.day) && l.day < 90)
    btn(page, "Next lesson →", () => go(l.day + 1), null, "primary");
  out.setAttribute("aria-live", "polite");
  if (state.completed.includes(l.day)) {
    const review = el(page, "details");
    el(review, "summary", "Review one working solution");
    el(review, "pre", l.solution);
  }
  studyApps.resources(page, l);
  side.querySelector(".selected")?.scrollIntoView({ block: "nearest" });
}
function editor(p) {
  const connection = el(p, "div", null, "row editor-connection");
  const connectionText = el(connection, "span");
  connectionText.setAttribute("role", "status");
  btn(connection, "Open Terminal", () => launch("Terminal"), SquareTerminal);
  function updateConnection() {
    connection.hidden = online;
    connectionText.textContent = disconnected
      ? "Linux is offline. Open Terminal to see the error and retry. Your unsaved text is still here."
      : "Linux is starting. You can write now and save when it is online.";
  }
  updateConnection();
  const connectionTimer = setInterval(updateConnection, 1000);
  windows
    .get("Editor")
    .controller.signal.addEventListener(
      "abort",
      () => clearInterval(connectionTimer),
      { once: true },
    );
  const row = el(p, "div", null, "row");
  const path = el(row, "input");
  path.value = "notes.txt";
  path.setAttribute("aria-label", "Relative file path");
  btn(
    row,
    "Save",
    async () => {
      await save();
      if (
        !path.value.trim() ||
        path.value.startsWith("/") ||
        path.value.split("/").some((n) => !n || n === "." || n === "..")
      )
        throw Error("Enter a file name");
      await request("write", [path.value, box.value]);
      await save();
      p.dirty = false;
      $("#Editor .bar b").textContent = "Editor";
      p.remember(path.value);
      notice("Saved ~/" + path.value);
    },
    null,
    "primary",
  );
  const box = el(p, "textarea");
  box.setAttribute("aria-label", "Source code");
  preview(p, box, el, btn);
  const foot = el(p, "div", null, "row");
  const position = el(foot, "small", "Line 1 · Col 1");
  const log = el(p, "output");
  function cursor() {
    const lines = box.value.slice(0, box.selectionStart).split("\n");
    position.textContent =
      "Line " + lines.length + " · Col " + (lines.at(-1).length + 1);
  }
  box.addEventListener("keyup", cursor);
  box.addEventListener("click", cursor);
  box.onkeydown = (e) => {
    if (e.key === "Tab" && !e.shiftKey && !e.ctrlKey) {
      e.preventDefault();
      box.setRangeText("    ", box.selectionStart, box.selectionEnd, "end");
      box.dispatchEvent(new Event("input"));
    } else if (
      e.key === "Enter" &&
      !e.ctrlKey &&
      !e.metaKey &&
      !e.isComposing
    ) {
      const indent = box.value
        .slice(0, box.selectionStart)
        .split("\n")
        .at(-1)
        .match(/^[ \t]+/)?.[0];
      if (indent) {
        e.preventDefault();
        box.setRangeText(
          "\n" + indent,
          box.selectionStart,
          box.selectionEnd,
          "end",
        );
        box.dispatchEvent(new Event("input"));
      }
    }
  };
  btn(foot, "Run saved file", async () => {
    if (p.dirty) throw Error("Save your changes first");
    if (me.focused() && live.network)
      throw Error("Networked programs pause during focus");
    await save();
    log.textContent = "Running in Linux…";
    try {
      const [code, text] = await request("run", path.value);
      log.textContent =
        text + "\nExit " + code + " · For interactive input use Terminal";
    } catch (e) {
      log.textContent = e.message;
    }
  });
  btn(foot, "Add as app", async () => {
    if (p.dirty || !Object.hasOwn(await save(), path.value))
      throw Error("Save your file first.");
    if (!/\.(py|sh|html)$/.test(path.value))
      throw Error("Choose a .py, .sh or .html file.");
    return launch("Store")?.addApp(path.value);
  });
  btn(foot, "Find", () => {
    const q = prompt("Find in this file");
    if (!q) return;
    let i = box.value.indexOf(q, box.selectionEnd);
    if (i < 0) i = box.value.indexOf(q);
    if (i < 0) return notice("No match");
    box.focus();
    box.setSelectionRange(i, i + q.length);
    cursor();
  });
  box.addEventListener("input", cursor);
  btn(foot, "Replace all", () => {
    const text = prompt("Exact text to replace");
    if (!text) return;
    if (!box.value.includes(text)) throw Error("No match");
    const next = prompt("Replacement text");
    if (next === null) return;
    box.setRangeText(
      box.value.split(text).join(next),
      0,
      box.value.length,
      "start",
    );
    box.dispatchEvent(new Event("input"));
    box.focus();
  });
  btn(foot, "Go to line", () => {
    const value = prompt("Line number");
    if (!value) return;
    const n = Number(value),
      lines = box.value.split("\n");
    if (!Number.isInteger(n) || n < 1 || n > lines.length)
      throw Error("Line outside file");
    const start = lines.slice(0, n - 1).reduce((a, b) => a + b.length + 1, 0);
    box.focus();
    box.setSelectionRange(start, start + lines[n - 1].length);
    box.scrollTop =
      (n - 1) * (parseFloat(getComputedStyle(box).lineHeight) || 20);
    cursor();
  });
  const wrap = btn(foot, "Wrap lines", () => {
    box.wrap = box.wrap === "off" ? "soft" : "off";
    box.style.whiteSpace = box.wrap === "off" ? "pre" : "pre-wrap";
    wrap.setAttribute("aria-pressed", String(box.wrap !== "off"));
  });
  wrap.setAttribute("aria-pressed", String(box.wrap !== "off"));
  btn(foot, "Lesson tests", () => {
    const l = lessons.find((l) => l.filename === path.value);
    if (!l) throw Error("Open a day file to run lesson tests");
    if (p.dirty) throw Error("Save your changes first");
    if (!me.allowed("Academy")) throw Error("Academy limit reached");
    go(l.day);
    Array.from(document.querySelectorAll("#Academy button"))
      .find((b) => b.textContent === "Run tests")
      ?.click();
  });
  codeSurface(p, box, path, row, foot, tools);
  box.spellcheck = false;
  box.setAttribute("aria-label", "Code");
  box.oninput = path.oninput = () => {
    p.dirty = true;
    $("#Editor .bar b").textContent = "Editor • unsaved";
  };
}
async function edit(name, starter = "") {
  const home = await save(),
    p = launch("Editor");
  if (!p) return;
  if (p.dirty && !confirm("Discard unsaved editor changes?")) return;
  p.querySelector(".preview").open = false;
  const data = Object.hasOwn(home, name)
    ? new TextDecoder("utf8", { fatal: true }).decode(
        Uint8Array.from(atob(home[name][0]), (c) => c.charCodeAt(0)),
      )
    : starter;
  if (data.includes("\0")) throw Error("Only UTF-8 text can be edited");
  p.querySelector("input").value = name;
  const editor = p.querySelector("textarea");
  editor.value = data;
  editor.setSelectionRange(0, 0);
  editor.scrollTop = editor.scrollLeft = 0;
  if (Object.hasOwn(home, name)) p.remember(name);
  p.highlight();
  p.querySelector("output").textContent = "";
  p.dirty = false;
  $("#Editor .bar b").textContent = "Editor";
  p.querySelector("textarea").focus();
}
function waitingForLinux(p, render) {
  if (online) return false;
  const hint = el(
    p,
    "p",
    "Waiting for Linux. Check Terminal for boot progress.",
  );
  const timer = setInterval(() => {
    if (!hint.isConnected) return clearInterval(timer);
    if (disconnected) {
      clearInterval(timer);
      hint.textContent = disconnected + ". Open Terminal for recovery.";
      return;
    }
    if (online) {
      clearInterval(timer);
      render(p).catch((e) => notice(e.message));
    }
  }, 500);
  return true;
}
async function files(p) {
  p.replaceChildren();
  const row = el(p, "div", null, "row");
  el(row, "strong", "/home/student");
  btn(row, "New file", () => edit("untitled.txt"));
  fileDrive(p, row, tools, () => files(p));
  btn(row, "Refresh", () => files(p));
  if (waitingForLinux(p, files)) return;
  const picker = el(p, "input");
  picker.type = "file";
  picker.hidden = picker.multiple = true;
  const folder = el(p, "input");
  folder.type = "file";
  folder.hidden = folder.webkitdirectory = true;

  const filter = el(p, "input");
  filter.placeholder = "Filter names or folders";
  const status = el(p, "p", "Reading home…");
  const list = el(p, "div");
  let home;
  try {
    home = await save();
  } catch (e) {
    status.textContent = e.message;
    return;
  }
  btn(row, "Import", () => picker.click());
  const size = Object.values(home).reduce((n, [s]) => n + atob(s).length, 0);
  status.textContent =
    Object.keys(home).length +
    " files · " +
    size.toLocaleString() +
    " bytes / " +
    live.capacity +
    " MiB";
  btn(row, "Import folder", () => folder.click());
  picker.onchange = folder.onchange = async ({ target }) => {
    const selected = Array.from(target.files);
    target.value = "";
    try {
      const entries = selected
        .map((f) => [f.webkitRelativePath || f.name, f])
        .filter(
          ([name]) =>
            !name
              .split("/")
              .some((part) =>
                /^(\.|node_modules$|venv$|__pycache__$|id_rsa|id_ed25519)|\.(key|pem|p12|pfx|pyc)$/i.test(
                  part,
                ),
              ),
        );
      if (!entries.length)
        throw Error(
          "No eligible files. Hidden files, common keys and dependencies are skipped.",
        );
      if (
        entries.reduce((n, [, f]) => n + f.size, size) >
        live.capacity * 1048576
      )
        throw Error("Selection exceeds remaining space");
      const batch = Object.create(null);
      for (const [name, f] of entries) {
        if (Object.hasOwn(home, name) || Object.hasOwn(batch, name))
          throw Error("Already exists in selection or home · " + name);
        const bytes = new Uint8Array(await f.arrayBuffer());
        let raw = "";
        for (let i = 0; i < bytes.length; i += 8192)
          raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
        batch[name] = [btoa(raw), 420];
      }
      status.textContent = "Importing " + entries.length + " files…";
      await request("import", batch);
      await files(p);
      notice(
        "Imported " +
          entries.length +
          " · skipped " +
          (selected.length - entries.length),
      );
    } catch (e) {
      status.textContent = e.message;
    }
  };
  const roots = new Set(
    Object.keys(home)
      .filter((path) => /(^|\/)test[^/]*\.py$/.test(path))
      .map((path) => path.slice(0, path.lastIndexOf("/") + 1) || "."),
  );
  if (roots.size) {
    const tests = el(p, "div", null, "row");
    const root = el(tests, "select");
    root.setAttribute("aria-label", "Python test folder");
    for (const name of roots)
      el(root, "option", name === "." ? "Home" : name).value = name;
    const result = el(p, "pre");
    const run = btn(tests, "Test modules", async () => {
      if (me.focused() && live.network)
        throw Error("Networked programs pause during focus");
      run.disabled = true;
      result.textContent = "Running test*.py with unittest…";
      try {
        const dir = root.value.replaceAll("'", "'\\''");
        const [code, msg] = await request(
          "test",
          "cd './" +
            dir +
            "' && PYTHONPATH=$PWD:$HOME python3 -B -m unittest discover",
        );
        result.textContent =
          (/Ran 0 tests? in/.test(msg)
            ? "No unittest cases discovered"
            : "Exit " + code) +
          "\n" +
          msg;
      } catch (e) {
        result.textContent = e.message;
      } finally {
        run.disabled = false;
      }
    });
  }
  for (const name of Object.keys(home).sort()) {
    const r = el(list, "div", null, "row entry");
    r.dataset.path = name;
    btn(r, name, () => edit(name), CodeXml);
    el(r, "small", atob(home[name][0]).length + " B");
    btn(r, "Download", () => {
      const a = document.createElement("a");
      a.download = name.split("/").at(-1);
      a.href = URL.createObjectURL(
        new Blob(
          [Uint8Array.from(atob(home[name][0]), (c) => c.charCodeAt(0))],
          { type: "application/octet-stream" },
        ),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    });
    if (live.engine === "Server" && live.drive)
      btn(
        r,
        "Archive",
        async () => {
          await request("drive", ["archive", name]);
          notice("Copied to /mnt/drive/" + name);
        },
        Archive,
      );
    btn(r, "Move", async () => {
      const dest = prompt("New relative path, including any folders", name);
      if (!dest || dest === name) return;
      if (dest.split("/").some((n) => !n || n === "." || n === ".."))
        throw Error("Use a path under home");
      await request("rename", [name, dest]);
      await files(p);
    });
    btn(r, "Delete", async () => {
      if (confirm("Delete " + name + "?")) {
        await request("delete", name);
        await files(p);
      }
    });
  }
  fileView(row, list, filter, home, size, live.capacity, tools);
  if (!Object.keys(home).length)
    el(p, "p", "Home is empty. Create a file or save a lesson here.");
}
function settings(panel) {
  const shell = el(panel, "div", null, "preferences");
  const menu = el(shell, "div", null, "pref-menu");
  const avatar = el(menu, "div", null, "identity");
  el(avatar, "span", state.name.slice(0, 1).toUpperCase());
  el(avatar, "strong", state.name || "Orbit");
  el(avatar, "small", live.engine + " · " + live.ram + " MiB");
  const p = el(shell, "div", null, "pref-page");
  let restartStatus;
  function updateRestartStatus() {
    if (!restartStatus) return;
    const pending = ["engine", "ram", "capacity", "drive", "network"].some(
      (key) => state[key] !== live[key],
    );
    restartStatus.textContent = pending
      ? "Changes saved. Restart Linux below to apply them. Save work in open Linux apps first."
      : "Running " +
        live.engine +
        " · " +
        live.ram +
        " MiB · " +
        (live.network ? "internet enabled" : "offline");
    restartStatus.dataset.pending = String(pending);
  }
  function section(title) {
    const heading = el(p, "h2", title);
    heading.tabIndex = -1;
    const sectionIcon = {
      Personalization: Palette,
      "Sound & keys": Volume2,
      System: Monitor,
      "Linux Update": RefreshCw,
      "Local AI": Sparkles,
      Storage: Database,
    };
    const jump = btn(
      menu,
      title,
      () => {
        p.scrollTop = heading.offsetTop - 12;
        heading.focus({ preventScroll: true });
      },
      sectionIcon[title],
    );
    if (title === "System") panel.system = () => jump.click();
  }
  section("Personalization");
  for (const [label, key, values] of [
    ["Profile", "name"],
    ["Theme", "theme", ["Light", "Dark", "Tide", "Rose"]],
    [
      "Wallpaper",
      "wall",
      [
        "Night",
        "Fjord",
        "Dusk",
        "Aurora",
        "Sunrise",
        "Bloom",
        "Lagoon",
        "Ember",
      ],
    ],
    ["Display · px", "size", [14, 15, 16, 18]],
    ["Success sound", "sound", [true, false]],
    ["Launcher shortcut", "key", ["Ctrl + K", "Ctrl + J"]],
    ["Guest RAM · MiB", "ram", memory[state.engine]],
    ["Synced home · MiB", "capacity", [1, 4, 8, 16]],
    ...(hostServer ? [["Linux runtime", "engine", ["Browser", "Server"]]] : []),
    ...(state.engine === "Server"
      ? [
          ["Virtual drive · MiB", "drive", [0, 256, 1024, 2048, 4096]],
          ["Internet access", "network", [false, true]],
        ]
      : []),
  ]) {
    if (key === "sound") {
      section("Sound & keys");
      btn(p, "Take the Orbit tour", walkthrough, BookOpen);
      for (const [key, label] of [
        ["twelve", "Use a 12-hour clock"],
        ["hideClock", "Hide desktop clock"],
        ["quiet", "Hide Nora on desktop"],
        ["lowPower", "Reduce effects and Linux refresh rate"],
      ]) {
        if (key === "quiet" && !hostServer) continue;
        const row = el(p, "label", label, "row preference");
        const check = el(row, "input");
        check.type = "checkbox";
        check.dataset.setting = key;
        check.checked = key === "lowPower" ? economical() : !!state[key];
        check.onchange = () => {
          state[key] = check.checked;
          persist();
          tick();
          refreshDesk();
        };
      }
    }
    if (key === "ram") {
      section("System");
      restartStatus = el(p, "p", "", "restart-status");
      restartStatus.setAttribute("role", "status");
      updateRestartStatus();
      monitor(p, tools);
      const machine = el(p, "div", null, "row ram-report");
      const message = el(
        machine,
        "span",
        live.engine + " · " + live.ram + " MiB assigned",
      );
      message.role = "status";
      const check = btn(machine, "Check RAM", async () => {
        check.disabled = true;
        try {
          message.textContent = await memoryReport(live);
        } catch (e) {
          message.textContent = e.message;
        } finally {
          check.disabled = false;
        }
      });
    }
    const r = el(p, "label", label, "row entry"),
      input = el(r, values ? "select" : "input");
    if (values) for (const v of values) input.add(new Option(String(v), v));
    input.value = state[key];
    if (key === "theme" || key === "wall") looks(p, input, el, btn, key);
    input.onchange = () => {
      state[key] = values
        ? values[input.selectedIndex]
        : input.value.slice(0, 32);
      if (key === "name") {
        me.draw();
        avatar.firstChild.textContent = state.name.slice(0, 1).toUpperCase();
        avatar.querySelector("strong").textContent = state.name || "Orbit";
      }
      if (key === "engine") {
        state.ram = state.engine === "Server" ? 1024 : 256;
        panel.replaceChildren();
        settings(panel);
        panel.system();
      }
      paint();
      updateRestartStatus();
    };
  }
  el(
    p,
    "p",
    hostServer
      ? "512 MiB uses a lightweight shell and Python. Select at least 1024 MiB for X11 apps. Reserve enough memory for Windows and Browser before selecting 4096 MiB. Each drive size selects a separate disk at /mnt/drive. Reboot to apply changes. Zero disconnects it. Network access allows the guest to reach the internet and local network."
      : "Start npm run server to use 64-bit Linux with 1–2 GiB RAM, a persistent disk and Alpine packages.",
  );
  const rebootButton = btn(p, "Save and reboot", async () => {
    if (windows.get("Editor")?.panel.dirty)
      throw Error("Save the open Editor file before restarting Linux.");
    rebootButton.disabled = true;
    try {
      if (online) await save();
      location.reload();
    } finally {
      rebootButton.disabled = false;
    }
  });
  if (hostServer) {
    section("Linux Update");
    if (live.engine !== "Server" || !live.network) {
      el(
        p,
        "p",
        "Choose Server, enable Internet access and reboot to check Alpine packages.",
      );
    } else {
      el(
        p,
        "p",
        "Updates affect this running guest. Rebooting restores the bundled versions. Close Linux apps before installing.",
      );
      const actions = el(p, "div", null, "row");
      const log = el(p, "pre", null, "update-log");
      log.role = "status";
      const check = btn(actions, "Check for updates", () => update("refresh"));
      const apply = btn(
        actions,
        "Install updates",
        () => update("upgrade"),
        null,
        "primary",
      );
      apply.disabled = true;
      async function update(op) {
        if (!online || me.focused())
          throw Error("Wait for Linux and exit focus mode first");
        if (
          op === "upgrade" &&
          !confirm("Upgrade Alpine packages for this session?")
        )
          return;
        check.disabled = apply.disabled = true;
        log.textContent =
          op === "refresh" ? "Checking Alpine…" : "Installing updates…";
        try {
          const [code, msg] = await request("package", [op, "all"]);
          log.textContent =
            (code
              ? "Operation failed"
              : op === "refresh"
                ? "Check complete"
                : "Update complete") +
            "\n" +
            msg;
          apply.disabled = Boolean(code) || op !== "refresh";
        } catch (e) {
          log.textContent = e.message;
        } finally {
          check.disabled = false;
        }
      }
    }
    section("Local AI");
    const status = el(p, "strong", "Checking local model…");
    el(
      p,
      "p",
      "Qwen 0.5B runs on your CPU. Scheduled questions run even with the tab closed while this computer stays awake and Orbit server is running.",
    );
    fetch("/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action: "list" }),
    })
      .then((r) => r.json())
      .then(
        (data) =>
          (status.textContent = data.available
            ? "Model installed · " +
              data.jobs.length +
              " scheduled · " +
              data.pending +
              " pending"
            : "Install on this PC with npm run model"),
      )
      .catch(() => (status.textContent = "Local server unavailable"));
    btn(p, "Open assistant", () => launch("Assistant"));
  }
  section("Storage");
  el(
    p,
    "p",
    "Regular home files save every 4 seconds. Virtual drives are separate from backups and reset. Save editor changes before leaving. Backups include settings, app data and progress. Export offline media separately in Player.",
  );
  const meter = el(p, "meter");
  meter.max = live.capacity * 1048576;
  meter.style.width = "100%";
  meter.setAttribute("aria-label", "Saved home storage");
  const info = el(p, "output");
  const usage = (files) => {
    meter.value = Object.values(files).reduce(
      (n, [s]) => n + atob(s).length,
      0,
    );
    info.textContent =
      meter.value +
      " bytes saved · " +
      live.capacity +
      " MiB available in total";
  };
  if (online)
    save()
      .then(usage)
      .catch((e) => (info.textContent = e.message));
  const row = el(p, "div", null, "row");
  btn(row, "Save now", async () => {
    const files = await save();
    usage(files);
  });
  btn(row, "Export", async () => {
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob([JSON.stringify({ version: 1, files: await save(), state })], {
        type: "application/json",
      }),
    );
    a.download = "orbit.json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  });
  const file = el(p, "input");
  file.type = "file";
  file.hidden = true;
  btn(row, "Restore", () => file.click());
  file.onchange = async () => {
    try {
      const b = JSON.parse(await file.files[0].text());
      if (
        b.version !== 1 ||
        !validApps(b.state.myApps, icons) ||
        !b.files ||
        !Array.isArray(b.state.apps) ||
        !b.state.apps.every((a) =>
          [
            "Focus",
            "Calculator",
            "Board",
            "Sketch",
            "Keys",
            "Flashcards",
            "DataLab",
            "Documents",
            "Soundscape",
          ].includes(a),
        ) ||
        !lessons[b.state.day - 1] ||
        ![192, 256, 384, 512, 1024, 1536, 2048, 4096].includes(b.state.ram)
      )
        throw Error("Invalid backup");
      let size = 0;
      for (const [name, [s, mode]] of Object.entries(b.files)) {
        if (
          !name ||
          name.startsWith("/") ||
          name.split("/").includes("..") ||
          !Number.isInteger(mode)
        )
          throw Error("Invalid file");
        size += atob(s).length;
      }
      if (size > 16777216) throw Error("Backup exceeds 16 MiB");
      b.state.network = false;
      b.state.drive = 0;
      b.state.capacity =
        [1, 4, 8, 16].find(
          (n) => size <= n * 1048576 && n >= (b.state.capacity || 1),
        ) || 16;
      if (confirm("Replace this workspace with a trusted backup?")) {
        await replaceHome(b.files);
        localStorage.vira = JSON.stringify(b.state);
        window.onbeforeunload = null;
        location.reload();
      }
    } catch (e) {
      notice(e.message);
    }
  };
  btn(row, "Reset", async () => {
    if (
      confirm("Erase Orbit files, offline media, progress and preferences?")
    ) {
      await (await import("./offline.js")).offline.clear();
      await replaceHome({});
      localStorage.removeItem("vira");
      window.onbeforeunload = null;
      location.reload();
    }
  });
}
window.onbeforeunload = (e) => {
  if (windows.get("Editor")?.panel.dirty) {
    e.preventDefault();
    e.returnValue = true;
  }
};
let resizeScene;
window.onresize = () => {
  clearTimeout(resizeScene);
  resizeScene = setTimeout(() => background(state.wall), 120);
  for (const w of windows.values()) {
    if (w.dataset.snap && innerWidth < 820) snap(w);
    if (w.offsetLeft + w.offsetWidth > innerWidth) w.style.left = "0";
    if (w.offsetTop > innerHeight - 150) w.style.top = "0";
  }
};
const terminalNotice = document.createElement("div");
terminalNotice.className = "terminalNotice";
terminalNotice.setAttribute("role", "status");
terminalNotice.textContent =
  "Starting Linux — terminal input is unavailable until Linux is online.";
const hiddenTerminal = el(document.body, "div", null, "parked");
attach(hiddenTerminal);
dock();
btn(
  $("header"),
  "Desktop",
  () => {
    for (const w of windows.values()) hide(w);
  },
  LayoutGrid,
  "session",
);
if (sessionStorage.orbitShop) {
  sessionStorage.removeItem("orbitShop");
  launch("Store")?.showLinux?.();
}
const startApp = new URL(location.href).searchParams.get("app");
if (["Me", "Academy", "Browser", "Terminal"].includes(startApp)) {
  history.replaceState(null, "", location.pathname);
  launch(startApp);
}
function recover(message) {
  terminalNotice.hidden = false;
  terminalNotice.textContent = message + ". ";
  el(
    terminalNotice,
    "span",
    live.engine === "Server"
      ? "Close other Orbit sessions and make sure the local server is running. Retry loads the last saved files."
      : "Retry loads the last saved files.",
  );
  const retry = btn(terminalNotice, "Retry Linux", async () => {
    retry.disabled = true;
    try {
      if (live.engine === "Server") {
        const status = await fetch("/vm/server.json", {
          cache: "no-store",
          signal: AbortSignal.timeout(3500),
        });
        if (!status.ok || !(await status.json()).available) throw Error();
      }
      location.reload();
    } catch {
      notice("Start Orbit.cmd on this computer, then retry.");
    } finally {
      retry.disabled = false;
    }
  });
  btn(terminalNotice, "Settings", () => launch("Settings")?.system());
}
let resumed = false;
boot(
  state.ram,
  (s) => {
    $("#status").textContent = disconnected || s;
    if (disconnected) {
      $("#status").classList.remove("online");
      recover(disconnected);
      for (const id of ["Store", "Display"])
        windows.get(id)?.panel.redrawPackages?.();
      return;
    }
    $("#status").classList.toggle("online", online);
    terminalNotice.hidden = online;
    terminalNotice.textContent = online
      ? ""
      : `${s} — terminal input is unavailable until Linux is online.`;
    if (online && !resumed) {
      resumed = true;
      linux.resume();
    }
  },
  live,
).catch((e) => {
  recover("Linux failed · " + e.message);
  notice(e.message);
});
