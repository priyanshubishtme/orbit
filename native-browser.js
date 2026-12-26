import {
  Minus,
  Download,
  ArrowLeft,
  ArrowRight,
  RotateCw,
  House,
  Plus,
  X,
  Star,
  NotebookPen,
  Globe,
  Play,
  Search,
  Volume2,
  VolumeX,
  BookOpen,
  PanelRight,
  Sparkles,
  Maximize,
  Minimize,
  CodeXml,
  ChartColumn,
  Layers,
  Hammer,
  BookmarkPlus,
  Library,
  CheckCheck,
  Trash2,
  createElement,
} from "lucide";
import { destination } from "./browser.js";

const send = (op, data = {}) =>
  window.chrome.webview.postMessage({ op, ...data });
let serial = 0;

export function desktopBridge({
  launch,
  notice,
  windows,
  save,
  online,
  me,
  btn,
}) {
  document.body.dataset.desktop = "true";
  function syncFocusPolicy() {
    if (window.orbitFocusPolicy)
      send("focusPolicy", { active: me.focused(), hosts: me.focusHosts() });
  }
  syncFocusPolicy();
  window.addEventListener("orbit:plan", syncFocusPolicy);
  const chromeBar = document.createElement("div");
  chromeBar.className = "orbit-frame";
  document.querySelector("header").append(chromeBar);
  let full = localStorage.orbitWindow !== "normal";
  const toggle = btn(chromeBar, "", () => screenMode(!full), Maximize);
  const mini = btn(chromeBar, "", () => send("minimize"), Minus);
  mini.title = mini.ariaLabel = "Minimize Orbit";
  const quit = btn(chromeBar, "", () => send("exitOrbit"), X);
  quit.title = quit.ariaLabel = "Close Orbit";
  function screenMode(on) {
    full = on;
    toggle.title = toggle.ariaLabel = on
      ? "Windowed desktop · F11"
      : "Full screen desktop · F11";
    toggle.replaceChildren(createElement(on ? Minimize : Maximize));
    localStorage.orbitWindow = on ? "full" : "normal";
    send("desktopFull", { id: on ? 1 : 0 });
  }
  if (window.orbitFrame) {
    screenMode(full);
    window.addEventListener("keydown", (e) => {
      if (
        document.fullscreenElement ||
        document.querySelector(".immersive") ||
        (document.querySelector("#Browser.active:not([hidden])") &&
          e.key === "F11")
      )
        return;
      if (e.key === "F11" && !e.repeat) {
        e.preventDefault();
        screenMode(!full);
      }
    });
  } else chromeBar.remove();
  window.orbitSave = async () => {
    try {
      if (online()) await save();
      send("saved");
    } catch {
      send("failed");
    }
  };
  window.chrome.webview.addEventListener("message", ({ data }) => {
    if (data.op === "foreground") {
      window.orbitForeground = data.active;
      if (data.active) window.dispatchEvent(new Event("focus"));
      return;
    }
    if (data.op === "companion")
      return document.querySelector(".summon")?.click();
    if (data.op === "error") return notice(data.reason);
    if (data.op === "popup") {
      try {
        if (
          !me.focused() ||
          (window.orbitFocusPolicy && me.focusWebsite(data.url))
        )
          launch("Browser")?.openTab(data.url);
      } catch (e) {
        notice(e.message);
      }
      return;
    }
    windows.get("Browser")?.panel.receive?.(data);
  });
}

export function nativeBrowser(
  p,
  {
    el,
    btn,
    state,
    launch,
    notice,
    me,
    persist,
    saved,
    note,
    updatePlayer,
    windows,
    focus,
    snap,
    studySplit,
  },
) {
  const host = windows.get("Browser");
  const signal = host.controller.signal;
  const tabs = el(p, "div", null, "web-tabs");
  const form = el(p, "form", null, "web-address");
  const actions = el(p, "div", null, "web-actions");
  const surface = el(p, "div", null, "web-surface");
  const list = [];
  let active, last;
  function icon(parent, title, fn, shape) {
    const b = btn(parent, "", fn, shape);
    b.title = title;
    b.setAttribute("aria-label", title);
    b.type = "button";
    return b;
  }
  const back = icon(form, "Back", () => control("back"), ArrowLeft);
  const forward = icon(form, "Forward", () => control("forward"), ArrowRight);
  const reload = icon(form, "Reload", () => control("reload"), RotateCw);
  icon(form, "Home", () => newTab(), House);
  const address = el(form, "input");
  address.type = "search";
  address.placeholder = "Search the web or enter a website";
  address.setAttribute("aria-label", "Website or search");
  el(form, "button", "Go", "primary");
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      navigate(address.value);
      address.blur();
    } catch (e) {
      notice(e.message);
    }
  };
  const mark = btn(actions, "Bookmark", () => control("bookmark"), Star);
  btn(
    actions,
    "Favorites",
    () => {
      if (active.url) newTab();
      surface.querySelector(".web-saved")?.scrollIntoView();
    },
    Library,
  );
  btn(
    actions,
    "Take notes",
    () =>
      active.url
        ? note(active.title || site(), active.url + "\n")
        : launch("Notes"),
    NotebookPen,
  );
  btn(
    actions,
    "Split with Notes",
    () => studySplit("Browser"),
    PanelRight,
    "study-split",
  );
  btn(
    actions,
    "Ask Orbit",
    () => {
      const panel = launch("Assistant");
      if (!panel) return;
      if (innerWidth >= 820) {
        snap(host, "left");
        snap(windows.get("Assistant"), "right");
      }
      panel.querySelector("form input")?.focus();
    },
    Sparkles,
  );
  const mute = btn(
    actions,
    "Mute",
    () => control(active.muted ? "unmute" : "mute"),
    Volume2,
  );
  const saveForLater = btn(
    actions,
    "Read later",
    () => {
      if (!active.url) throw Error("Open a page first.");
      const target = readingUrl(active.url);
      const entry = reading().find((r) => r.url === target);
      if (entry) entry.done = false;
      else {
        if (reading().length >= 32)
          throw Error(
            "Remove a saved page first. Your reading list holds 32 links.",
          );
        reading().unshift({
          url: target,
          title: (active.title || site()).slice(0, 120),
          done: false,
        });
      }
      persist();
      drawReading();
      notice("Saved to the reading list on Browser Home.");
    },
    BookmarkPlus,
  );
  if (window.orbitFrame)
    btn(
      actions,
      "Downloads",
      () => send("downloads", { id: active.url ? active.id : 0 }),
      Download,
    );
  const expand = btn(actions, "Full screen", () => immersive(true), Maximize);
  expand.title = "Full screen · F11";
  const exit = btn(
    p,
    "Exit full screen",
    () => immersive(false),
    Minimize,
    "web-exit",
  );
  exit.hidden = true;
  function immersive(on) {
    if (host.classList.contains("immersive") === on) return;
    host.classList.toggle("immersive", on);
    exit.hidden = !on;
    send(on ? "expand" : "shrink");
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (!host.classList.contains("active") || host.hidden) return;
      if (e.key === "F11") {
        e.preventDefault();
        immersive(exit.hidden);
      }
      if (e.key === "Escape") immersive(false);
    },
    { signal },
  );
  const home = el(surface, "div", null, "web-home");
  const engines = {
    Google: "https://www.google.com/search?q=",
    YouTube: "https://www.youtube.com/results?search_query=",
    DuckDuckGo: "https://duckduckgo.com/?q=",
    Wikipedia: "https://en.wikipedia.org/wiki/Special:Search?search=",
  };
  let engine = Object.hasOwn(engines, localStorage.orbitEngine)
    ? localStorage.orbitEngine
    : "Google";
  const hero = el(home, "div", null, "web-hero");
  el(hero, "small", "ORBIT   /   BROWSER");
  el(hero, "h1", "What are you curious about?");
  const choices = el(hero, "div", null, "web-choice");
  for (const name of Object.keys(engines)) {
    const b = btn(choices, name, () => {
      engine = name;
      localStorage.orbitEngine = name;
      syncEngine();
      input.focus();
    });
    b.setAttribute("aria-label", "Search with " + name);
  }
  function syncEngine() {
    for (const b of choices.children)
      b.setAttribute("aria-pressed", String(engine === b.textContent));
    input.placeholder = "Search " + engine + " or paste an address";
    address.placeholder = input.placeholder;
  }
  const search = el(hero, "form", null, "row web-launch");
  const input = el(search, "input");
  syncEngine();
  input.setAttribute("aria-label", "Search the web");
  el(search, "button", "Search", "primary");
  search.onsubmit = (e) => {
    e.preventDefault();
    try {
      navigate(input.value);
      input.value = "";
    } catch (e) {
      notice(e.message);
    }
  };
  const quick = el(home, "div", null, "web-quick");
  for (const [name, url, shape] of [
    ["YouTube", "https://www.youtube.com/", Play],
    ["Google", "https://www.google.com/", Search],
    ["Wikipedia", "https://en.wikipedia.org/", Globe],
    ["Python docs", "https://docs.python.org/3/", BookOpen],
    ["MDN guides", "https://developer.mozilla.org/", CodeXml],
    ["CodeCrafters", "https://app.codecrafters.io/catalog", Hammer],
    ["DataCamp", "https://www.datacamp.com/", ChartColumn],
    ["Master.dev", "https://master.dev/", Layers],
  ])
    btn(quick, name, () => navigate(url), shape);
  // Save only pages explicitly selected by the student. Never record a session or form state.
  function readingUrl(url) {
    const u = new URL(url);
    if (!destination(u.href).url) throw Error("Choose an HTTPS page.");
    const video =
      ["youtube.com", "www.youtube.com", "m.youtube.com"].includes(
        u.hostname,
      ) && u.pathname === "/watch"
        ? u.searchParams.get("v")
        : null;
    u.hash = u.search = "";
    if (video && /^[a-zA-Z0-9_-]{11}$/.test(video))
      u.searchParams.set("v", video);
    return u.href;
  }
  state.readingList = (
    Array.isArray(state.readingList) ? state.readingList : []
  )
    .filter((entry) => {
      try {
        return (
          typeof entry?.title === "string" &&
          readingUrl(entry.url) === entry.url
        );
      } catch {
        return false;
      }
    })
    .slice(0, 32);
  const reading = () => state.readingList;
  const shelf = el(home, "section", null, "reading-shelf");
  function drawReading() {
    shelf.replaceChildren();
    const line = el(shelf, "div", null, "row");
    const count = reading().filter((r) => !r.done).length;
    const h = el(line, "h2", "Reading list");
    h.prepend(createElement(Library));
    el(line, "small", count + " left");
    if (!reading().length) {
      el(
        shelf,
        "small",
        "Choose Read later on a page, then close its tab to free memory. Links stay here without search parameters, except YouTube video IDs.",
      );
      return;
    }
    for (const entry of reading()) {
      const row = el(shelf, "div", null, "row reading-row");
      const read = btn(row, entry.title, () => navigate(entry.url), BookOpen);
      read.title = entry.url;
      el(read, "small", new URL(entry.url).hostname);
      const done = icon(
        row,
        entry.done ? "Mark unread" : "Mark read",
        () => {
          entry.done = !entry.done;
          persist();
          drawReading();
        },
        CheckCheck,
      );
      done.setAttribute("aria-pressed", String(!!entry.done));
      row.classList.toggle("finished", !!entry.done);
      icon(
        row,
        "Remove from reading list",
        () => {
          reading().splice(reading().indexOf(entry), 1);
          persist();
          drawReading();
        },
        Trash2,
      );
    }
  }
  drawReading();
  const favorites = el(home, "div", null, "web-saved");
  function refresh() {
    favorites.replaceChildren();
    el(favorites, "h2", "Favorites");
    if (!saved.length)
      el(favorites, "p", "Choose Bookmark on a page to save it here.");
    for (const url of saved) {
      const row = el(favorites, "div", null, "row entry");
      btn(row, url, () => navigate(url), Star);
      btn(row, "Forget", () => {
        saved.splice(saved.indexOf(url), 1);
        persist();
        refresh();
        updatePlayer();
      });
    }
  }
  refresh();
  const site = () => (active?.url ? new URL(active.url).hostname : null);
  function draw() {
    tabs.replaceChildren();
    for (const tab of list) {
      const group = el(tabs, "div", null, active === tab ? "chosen" : "");
      const b = btn(
        group,
        tab.title || (tab.url ? new URL(tab.url).hostname : "Start"),
        () => select(tab),
        tab.muted ? VolumeX : Globe,
      );
      b.title = tab.title || tab.url || "Start";
      icon(group, "Close tab", () => close(tab), X);
    }
    icon(tabs, "New tab", () => newTab(), Plus);
    if (document.activeElement !== address) address.value = active.url;
    back.disabled = !active.back;
    forward.disabled = !active.forward;
    saveForLater.disabled =
      reload.disabled =
      mark.disabled =
      mute.disabled =
        !active.url;
    mute.lastChild.textContent = active.muted ? "Unmute" : "Mute";
    home.hidden = !!active.url;
    tabs
      .querySelector(".chosen")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
    arrange();
  }
  function select(tab) {
    if (active !== tab) host.classList.remove("theater");
    active = tab;
    address.value = tab.url;
    draw();
    if (!tab.url) {
      input.value = "";
      input.focus();
    }
  }
  function newTab(url) {
    if (url) destination(url);
    if (list.length >= 24) throw Error("Close a tab to open another.");
    const tab = { id: ++serial, url: "" };
    list.push(tab);
    select(tab);
    if (url) navigate(url);
  }
  function navigate(value) {
    const target = destination(value);
    const url =
      target.url || engines[engine] + encodeURIComponent(target.query);
    const u = new URL(url);
    if (
      ["localhost", "[::1]"].includes(u.hostname) ||
      u.hostname.startsWith("127.")
    )
      throw Error("Choose a non-loopback site.");
    me.visit(url);
    active.url = url;
    active.title = u.hostname;
    active.lastHost = u.hostname;
    address.value = url;
    address.blur();
    send("navigate", { id: active.id, url });
    draw();
  }
  function close(tab) {
    const index = list.indexOf(tab);
    if (index < 0) return;
    list.splice(index, 1);
    send("close", { id: tab.id });
    if (!list.length) return newTab();
    if (tab === active) select(list[Math.min(index, list.length - 1)]);
    else draw();
  }
  function control(op, arg) {
    if (op === "new") return newTab(arg);
    if (op === "close") return close(active);
    if (op === "switch") {
      const tab = list[+arg - 1];
      if (!tab) throw Error("Choose a tab from 1 to " + list.length);
      return select(tab);
    }
    if (op === "next" || op === "previous")
      return select(
        list[
          (list.indexOf(active) + (op === "next" ? 1 : -1) + list.length) %
            list.length
        ],
      );
    if (!active.url) throw Error("Open a website first.");
    if (op === "bookmark") {
      if (!saved.includes(active.url)) saved.unshift(active.url);
      persist();
      refresh();
      updatePlayer();
      notice("Saved in Favorites");
      return;
    }
    if ((op === "back" || op === "forward") && !active[op])
      throw Error("No more pages in this direction.");
    send(op, { id: active.id, text: arg });
  }
  function shortcut(key) {
    if (key === "F11") return immersive(exit.hidden);
    if (key === "Escape") return immersive(false);
    if (key === "L") {
      address.focus();
      address.select();
    } else if (key === "T") newTab();
    else if (key === "W") close(active);
  }
  window.addEventListener(
    "keydown",
    (e) => {
      if (
        host.hidden ||
        !host.classList.contains("active") ||
        !e.ctrlKey ||
        !["l", "w", "t"].includes(e.key)
      )
        return;
      e.preventDefault();
      shortcut(e.key.toUpperCase());
    },
    { signal },
  );
  // Shell input events do not fire inside a separate website control.
  let lastCheck = 0;
  function engaged(now) {
    if (!active?.url) return false;
    if (now - lastCheck >= 3000) {
      lastCheck = now;
      send("activity", { id: active.id });
    }
    return now - (active.lastActivity || 0) < 6500;
  }
  function receive(data) {
    if (data.op === "shortcut") return shortcut(data.key);
    const tab = list.find((t) => t.id === data.id);
    if (!tab) return;
    if (data.op === "activity" && tab === active) {
      tab.lastActivity = Date.now();
      return;
    }
    if (data.op === "matches" && tab === active) {
      notice(
        data.count === 1 ? "1 match on page" : data.count + " matches on page",
      );
      return;
    }
    if (data.op === "focus" && tab === active && !host.hidden) {
      focus(host);
      return;
    }
    if (data.op === "closed") return close(tab);
    if (data.op === "theater") {
      if (tab === active) host.classList.toggle("theater", data.active);
      return;
    }
    if (data.op === "state") {
      const next = new URL(data.url);
      if (next.protocol !== "https:" || next.username || next.password) return;
      if (me.siteBlocked(next.hostname)) {
        notice("Daily site limit reached for " + next.hostname);
        return close(tab);
      }
      if (tab.lastHost !== next.hostname) {
        me.visit(next.href);
        tab.lastHost = next.hostname;
      }
      Object.assign(tab, data);
      draw();
    }
  }
  function rect(node) {
    const b = node.getBoundingClientRect(),
      d = devicePixelRatio;
    return {
      x: Math.round(b.x * d),
      y: Math.round(b.y * d),
      w: Math.round(b.width * d),
      h: Math.round(b.height * d),
    };
  }
  // WebView2 controls have their own native window. Clip areas obscured by
  // floating apps, search, and desktop notifications, including during drag.
  function arrange() {
    if (!host.classList.contains("active") || host.hidden) immersive(false);
    const shown =
      active?.url &&
      !host.hidden &&
      host.isConnected &&
      !document.querySelector("dialog[open]");
    const holes = [];
    if (shown) {
      for (const w of windows.values())
        if (!w.hidden && +w.style.zIndex > +host.style.zIndex)
          holes.push(rect(w));
      for (const w of document.querySelectorAll(
        "aside:not([hidden]),#toast:not([hidden]),#dock-tip:not([hidden]),.orbit-context:not([hidden])",
      ))
        holes.push(rect(w));
    }
    const next = shown ? { id: active.id, ...rect(surface), holes } : { id: 0 };
    const key = JSON.stringify(next);
    if (key !== last) {
      send("layout", next);
      last = key;
    }
  }
  let scheduled = false;
  function schedule() {
    if (scheduled || signal.aborted) return;
    scheduled = true;
    requestAnimationFrame(() => {
      scheduled = false;
      if (!signal.aborted) arrange();
    });
  }
  const bounds = new ResizeObserver(schedule);
  bounds.observe(surface);
  const changes = new MutationObserver((records) => {
    if (
      records.some(({ target }) =>
        target.matches(
          "body,dialog,main,.window,aside,#toast,#dock-tip,.orbit-context",
        ),
      )
    )
      schedule();
  });
  changes.observe(document.body, {
    subtree: true,
    childList: true,
    attributes: true,
    attributeFilter: ["class", "hidden", "style", "open", "data-snap"],
  });
  window.addEventListener("resize", schedule, { signal });
  document.addEventListener("animationend", schedule, { signal });
  document.addEventListener("transitionend", schedule, { signal });
  signal.addEventListener("abort", () => {
    immersive(false);
    bounds.disconnect();
    changes.disconnect();
    for (const t of list) send("close", { id: t.id });
    send("layout", { id: 0 });
  });
  Object.assign(p, {
    receive,
    engaged,
    tabList: () =>
      list
        .map(
          (tab, i) =>
            (tab === active ? "• " : "") +
            (i + 1) +
            ". " +
            (tab.title || (tab.url ? new URL(tab.url).hostname : "Start")),
        )
        .join("\n"),
    control,
    openTab: (url) => (active.url ? newTab(url) : navigate(url)),
    navigate,
    site,
    refreshFavorites: refresh,
    suspend: arrange,
  });
  newTab();
  schedule();
}
