import { insights } from "./insights.js";
import { progress, roadmap } from "./path.js";
import { earlierUnfinished, carryUnfinished } from "./personal-tasks.js";
import { appIcon } from "./art.js";
import {
  createElement,
  Timer,
  CircleUserRound,
  CheckCheck,
  NotebookPen,
  ArrowUpRight,
  BookOpen,
  Play,
  Pause,
  Plus,
  ListChecks,
} from "lucide";
export function personal({
  state,
  el,
  btn,
  launch,
  go,
  persist,
  windows,
  hide,
  notice,
  apps,
  edit,
  studySplit,
  project,
  studios,
  live,
}) {
  const $ = (s) => document.querySelector(s);
  const day = (i = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + i);
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join("-");
  };
  const profile = (state.personal ??= {
    days: {},
    limits: {},
    categories: {},
    tracking: true,
    tasks: {},
    until: 0,
  });
  profile.tasks ??= {};
  profile.days ??= {};
  profile.limits ??= {};
  profile.categories ??= {};
  profile.siteLimits ??= {};
  if (!Array.isArray(profile.focusSites)) profile.focusSites = [];
  // Accept only canonical HTTPS hostnames and use exact matches.
  function focusHosts() {
    return profile.focusSites
      .filter(
        (host) =>
          typeof host === "string" &&
          host.length <= 253 &&
          /^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(host) &&
          !host.includes("..") &&
          !host.startsWith("127.") &&
          host !== "localhost",
      )
      .slice(0, 24);
  }
  function focusWebsite(url) {
    try {
      const parsed = new URL(url);
      return (
        parsed.protocol === "https:" &&
        !parsed.username &&
        !parsed.password &&
        focusHosts().includes(parsed.hostname)
      );
    } catch {
      return false;
    }
  }
  const siteBlocked = (host) =>
    profile.tracking &&
    Object.hasOwn(profile.siteLimits, host) &&
    profile.siteLimits[host] > 0 &&
    (today().siteSeconds?.[host] || 0) >= profile.siteLimits[host] * 60;

  const today = () =>
    (profile.days[day()] ??= { usage: {}, sites: {}, focus: 0 });
  const tasks = () => (profile.tasks[day()] ??= []);
  const time = (n) =>
    n >= 3600
      ? Math.floor(n / 3600) + "h " + Math.floor((n % 3600) / 60) + "m"
      : n >= 60
        ? Math.floor(n / 60) + " min"
        : Math.floor(n) + "s";
  const total = (d) => Object.values(d?.usage || {}).reduce((a, b) => a + b, 0);
  const focused = () => profile.until > Date.now();
  const category = (name) =>
    profile.categories[name] ||
    ([
      "Academy",
      "Notes",
      "Terminal",
      "Editor",
      "Files",
      "Keys",
      "Flashcards",
      "DataLab",
      "Documents",
      "Calculator",
      "Board",
      "Focus",
      "Study room",
    ].includes(name)
      ? "Study"
      : "Other");
  const studyTools = [
    "Academy",
    "Notes",
    "Editor",
    "Files",
    "Calculator",
    "Keys",
    "Flashcards",
    "DataLab",
    "Documents",
    "Board",
    "Focus",
    "Study room",
    "Soundscape",
    "Player",
    ...(!live.network ? ["Terminal"] : []),
  ];
  const focusApps = (profile.focusApps ??= {});
  const included = (name) =>
    name === "Browser"
      ? Boolean(window.orbitFocusPolicy && focusHosts().length)
      : studyTools.includes(name) && (focusApps[name] ?? name !== "Player");
  const allowed = (name) =>
    ["Me", "Settings"].includes(name) ||
    ((!focused() || included(name)) &&
      (!profile.tracking ||
        !profile.limits[name] ||
        (today().usage[name] || 0) < profile.limits[name] * 60));
  const countdown = () => {
    const s = Math.max(0, Math.ceil((profile.until - Date.now()) / 1000));
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  };
  const nav = btn(
    $("header"),
    "Me",
    () => launch("Me"),
    CircleUserRound,
    "session",
  );
  const desk = el($("main"), "div", null, "desktop");
  const actions = el(desk, "div", null, "shortcuts");
  const options = [
    "Files",
    "Notes",
    live.engine === "Server" && live.ram !== 512 ? "Display" : "Terminal",
    "Browser",
  ];
  for (const key of options) {
    const shortcut = btn(actions, key === "Display" ? "Linux apps" : key, () =>
      launch(key),
    );
    shortcut.dataset.app = key;
    shortcut.prepend(appIcon(key));
  }
  const dateLine = el(desk, "div", null, "deskdate");
  const clock = el(desk, "div", null, "clock");
  const eyebrow = el(desk, "div", null, "greeting");
  const cards = el(desk, "div", null, "cards");
  const next = () => {
    if (profile.goal) return progress(state).next;
    const i = state.completed;
    return Array.from({ length: 90 }, (_, n) => n + 1).find(
      (n) => !i.includes(n),
    );
  };
  function block() {
    for (const w of windows.values())
      if ((!w.hidden || w.id === "Browser") && !allowed(w.id))
        hide(w, w.id !== "Display");
  }
  function session(minutes = profile.sprint || 25) {
    if (focused()) {
      if (!confirm("End this focus session early?")) return;
      profile.until = 0;
    } else {
      if (!Number.isInteger(minutes) || minutes < 1 || minutes > 180)
        throw Error("Choose 1–180 minutes");
      profile.sprint = minutes;
      profile.until = Date.now() + minutes * 60000;
      // Always close existing pages at the start. Reopen approved sites after
      // the native host has received the Focus policy.
      if (windows.has("Browser")) hide(windows.get("Browser"), true);
      block();
      windows.get("Player")?.panel.suspend?.();
    }
    persist();
    draw();
    refresh();
  }
  function draw() {
    window.dispatchEvent(new Event("orbit:plan"));
    desk.classList.toggle("deep-focus", focused());
    cards.replaceChildren();
    const n = next();
    const a = el(cards, "section", null, "today-lesson");
    const label = el(a, "div", null, "caption");
    label.append(createElement(BookOpen));
    const path = profile.goal && progress(state);
    el(label, "small", path ? path.name : "Academy");
    el(
      label,
      "span",
      path
        ? path.count + " / " + path.order.length
        : state.completed.length + " / 90",
    );
    el(a, "h2", n ? "Day " + n + " · " + apps.lesson(n) : "Path complete");
    const bar = el(a, "progress");
    bar.max = path ? path.order.length : 90;
    bar.value = path ? path.count : state.completed.length;
    bar.setAttribute("aria-label", "Academy progress");
    const more = btn(a, n ? "Continue learning" : "Review your work", () =>
      go(n || state.day),
    );
    more.append(createElement(ArrowUpRight));
    const f = el(cards, "section", null, "today-focus");
    const focusHeader = el(f, "div", null, "caption");
    focusHeader.append(createElement(Timer));
    el(focusHeader, "small", focused() ? "Focusing" : "Focus");
    const task = btn(focusHeader, "", () => launch("Me"), ListChecks);
    task.title = "Open daily plan";
    el(
      f,
      "h2",
      focused()
        ? countdown()
        : String(profile.sprint || 25).padStart(2, "0") + ":00",
      "count",
    );
    const remaining = tasks().filter((t) => !t.done).length;
    if (!focused()) {
      const presets = el(f, "div", null, "sprint-presets");
      for (const duration of [15, 25, 50]) {
        const b = btn(presets, duration + "m", () => {
          profile.sprint = duration;
          persist();
          draw();
          desk.querySelector('.sprint-presets [aria-pressed="true"]')?.focus();
        });
        b.ariaLabel = "Set focus to " + duration + " minutes";
        b.setAttribute(
          "aria-pressed",
          String(duration === (profile.sprint || 25)),
        );
      }
    } else {
      const dial = el(f, "div", null, "focus-face");
      el(dial, "span", "IN FOCUS");
      dial.append(f.querySelector(".count"));
      el(
        dial,
        "small",
        "Until " +
          new Date(profile.until).toLocaleTimeString([], {
            hour: "2-digit",
            minute: "2-digit",
            hour12: !!state.twelve,
          }),
      );
      const info = el(f, "div", null, "focus-goal");
      const todo = tasks().find((t) => !t.done);
      const lesson = n
        ? "Day " + n + " · " + apps.lesson(n)
        : "Review your work";
      el(info, "small", todo ? "NEXT TASK" : "YOUR LEARNING PATH");
      el(info, "h2", todo?.text || lesson);
      const links = el(info, "div", null, "focus-links");
      if (todo)
        btn(
          links,
          "Mark done",
          () => {
            todo.done = true;
            changed();
          },
          CheckCheck,
        );
      if (n && allowed("Academy")) btn(links, "Lesson", () => go(n), BookOpen);
      if (allowed("Notes"))
        btn(links, "Notes", () => launch("Notes"), NotebookPen);
      if (profile.tracking) el(info, "span", "", "focus-record");
    }
    const r = el(f, "div", null, "row");
    btn(
      r,
      focused() ? "End focus" : "Start focus",
      () => session(),
      focused() ? Pause : Play,
    );
    btn(
      r,
      remaining
        ? remaining + (remaining === 1 ? " task" : " tasks")
        : "Add task",
      () => {
        const panel = launch("Me");
        panel?.querySelector("form input")?.focus();
      },
      remaining ? null : Plus,
    );
    tick();
  }
  function tick() {
    dateLine.textContent = new Date().toLocaleDateString([], {
      weekday: "long",
      month: "long",
      day: "numeric",
    });
    if (focused()) {
      cards.querySelector(".count").textContent = countdown();
      const fraction = Math.max(
        0,
        1 - (profile.until - Date.now()) / (60000 * (profile.sprint || 25)),
      );
      cards.style.setProperty("--elapsed", (fraction * 360).toFixed(2) + "deg");
      const record = cards.querySelector(".focus-record");
      if (record)
        record.textContent = time(today().focus || 0) + " active focus today";
    }
    clock.textContent = new Date().toLocaleTimeString([], {
      hour: "2-digit",
      minute: "2-digit",
      hour12: !!state.twelve,
    });
    eyebrow.textContent =
      "Good " +
      (new Date().getHours() < 12
        ? "morning"
        : new Date().getHours() < 18
          ? "afternoon"
          : "evening") +
      ", " +
      state.name;
    nav.lastChild.textContent = focused() ? "Focus  " + countdown() : "My day";
  }
  function addTask(text) {
    if (text.trim())
      tasks().push({ text: text.trim().slice(0, 240), done: false });
    changed();
  }
  function passed(n) {
    const task = tasks().find(
      (t) => t.text === "Day " + n + " · " + apps.lesson(n),
    );
    if (task) task.done = true;
    changed();
    if (profile.goal) notice("Lesson passed. " + planSummary());
  }
  function studyNow() {
    const n = next();
    if (
      !n &&
      ["Data science", "Web development", "Front-end development"].includes(
        profile.goal?.path,
      )
    )
      return studios(
        profile.goal.path === "Data science"
          ? "Data science"
          : "Web development",
      );
    if (!n) return launch("Me")?.openPlan();
    if (!allowed("Academy") || !allowed("Notes"))
      throw Error("Check your limits for Academy and Notes.");
    const label = "Day " + n + " · " + apps.lesson(n);
    if (!tasks().some((t) => t.text === label)) addTask(label);
    go(n);
    studySplit("Academy");
    return "Opened " + label + " with Notes and added it to your plan.";
  }
  function changed() {
    persist();
    draw();
    refresh();
  }
  function refresh() {
    const w = windows.get("Me");
    if (w) me(w.panel);
    windows.get("Board")?.panel.refresh?.();
  }
  const byTime = (entries) =>
    Object.entries(entries || {}).sort((a, b) => b[1] - a[1]);
  function brief() {
    const d = today(),
      session = tasks(),
      pending = session.filter((t) => !t.done),
      dayNumber = next();
    const result = [
      session.length
        ? `${session.length - pending.length} of ${session.length} tasks done.`
        : "No tasks planned for today.",
    ];
    if (pending.length) result.push("Up next · " + pending[0].text);
    if (dayNumber)
      result.push(
        "Next lesson · Day " + dayNumber + " · " + apps.lesson(dayNumber),
      );
    else result.push("Learning path complete.");
    if (profile.goal) result.push(planSummary());
    if (!profile.tracking) result.push("Activity tracking is paused.");
    else {
      const ranked = byTime(d.usage),
        sites = byTime(d.siteSeconds);
      result.push(time(total(d)) + " active · " + time(d.focus) + " focused.");
      if (ranked.length)
        result.push(
          "Top apps · " +
            ranked
              .slice(0, 3)
              .map(([name, s]) => name + " " + time(s))
              .join(" / "),
        );
      if (sites.length)
        result.push(
          "Top site in Orbit · " + sites[0][0] + " " + time(sites[0][1]),
        );
    }
    if (focused()) result.push(countdown() + " left in focus.");
    return result.join("\n");
  }
  function studyTime(d = today()) {
    let seconds = Object.entries(d.usage)
      .filter(([name]) => category(name) === "Study")
      .reduce((n, [, sec]) => n + sec, 0);
    if (category("Browser") !== "Study") {
      for (const site of profile.studySites || [])
        seconds += d.browserTime?.[site] || 0;
    }
    return Math.min(total(d), seconds);
  }
  function planSummary() {
    const goal = profile.goal;
    if (!goal) return brief();
    const day = next();
    const minutes = Math.ceil(goal.minutes - studyTime() / 60);
    return (
      (day ? "Next · " + apps.lesson(day) : goal.path + " complete") +
      ". " +
      (!profile.tracking
        ? "Time tracking paused."
        : minutes > 0
          ? minutes + " min left today."
          : "Daily goal reached.")
    );
  }
  function me(p) {
    p.replaceChildren();
    const d = today(),
      used = total(d);
    const overview = insights(p, {
      profile,
      state,
      el,
      btn,
      studyTime,
      tasks,
      day,
      total,
      time,
      studyNow,
      launch,
    });
    const row = el(p, "div", null, "row metrics");
    const study = studyTime();
    const numbers = [];
    for (const [label, value] of [
      ["Active", used],
      ["Study", study],
      ["Other", used - study],
      ["Focused", d.focus],
    ]) {
      const c = el(row, "div");
      el(c, "small", label);
      numbers.push(el(c, "strong", time(value)));
    }
    p.tickStats = () => {
      if (!row.isConnected) return;
      overview.update();
      const used = total(d),
        study = studyTime();
      [used, study, used - study, d.focus].forEach(
        (v, i) => (numbers[i].textContent = time(v)),
      );
    };
    roadmap(p, {
      state,
      el,
      btn,
      go,
      launch,
      apps,
      open,
      focused,
      studyTime,
      time,
      tasks,
      addTask,
      changed,
      studySplit,
      project,
      studios,
      edit,
      windows,
      persist,
      back: () => me(p),
    });
    const focusArea = el(p, "section", null, "my-focus-card");
    const focusHeading = el(focusArea, "div", null, "my-card-heading");
    el(focusHeading, "small", "YOUR STUDY SESSION");
    el(focusHeading, "h2", "Make space to focus");
    const rec = el(focusArea, "div", null, "row focus-start");
    const minutes = el(rec, "input");
    minutes.type = "number";
    minutes.value = profile.sprint || 25;
    minutes.min = 1;
    minutes.max = 180;
    minutes.setAttribute("aria-label", "Focus minutes");
    if (focused()) minutes.hidden = true;
    btn(
      rec,
      focused() ? "End focus" : "Start focus · minutes",
      () => session(+minutes.value),
      null,
      "primary",
    );
    btn(rec, "Refresh", refresh);
    btn(rec, "Open study room", () => launch("Study room"), BookOpen);
    el(
      focusArea,
      "p",
      window.orbitFocusPolicy
        ? "Choose study tools before starting. Existing browser tabs close when Focus starts. You can reopen the exact websites listed below. Networked Terminal is unavailable during Focus. Other apps are outside Orbit’s controls."
        : "Choose study tools before starting. Focus closes Browser and pauses external links and networked Terminal. Other apps are outside Orbit’s controls.",
    );
    const choices = el(focusArea, "details");
    el(choices, "summary", "Study tools during focus");
    const tools = el(choices, "div", null, "row");
    for (const name of studyTools.filter((n) => apps.names().includes(n))) {
      const label = el(tools, "label", null, "row");
      const box = el(label, "input");
      box.type = "checkbox";
      box.checked = included(name);
      box.disabled = focused();
      box.onchange = () => {
        focusApps[name] = box.checked;
        persist();
      };
      el(label, "span", name);
    }
    if (window.orbitFocusPolicy) {
      const sites = el(focusArea, "div", null, "focus-sites");
      el(sites, "h3", "Websites for Focus");
      el(
        sites,
        "p",
        "Add exact HTTPS hosts before starting. Redirects to other hosts are blocked, so sign-in may require its own host. Embedded content and apps outside Orbit are not blocked.",
      );
      const siteForm = el(sites, "form", null, "row");
      const siteInput = el(siteForm, "input");
      siteInput.type = "text";
      siteInput.ariaLabel = "Website allowed during Focus";
      siteInput.placeholder = "e.g. developer.mozilla.org";
      siteInput.maxLength = 253;
      siteInput.disabled = focused();
      const addSite = el(siteForm, "button", "Add website");
      addSite.disabled = focused();
      siteForm.onsubmit = (event) => {
        event.preventDefault();
        if (focused()) return;
        try {
          const raw = siteInput.value.trim();
          const parsed = new URL(raw.includes("://") ? raw : "https://" + raw);
          if (
            parsed.protocol !== "https:" ||
            parsed.username ||
            parsed.password ||
            parsed.port ||
            !/^[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?$/.test(parsed.hostname) ||
            parsed.hostname.includes("..") ||
            parsed.hostname === "localhost" ||
            parsed.hostname.startsWith("127.")
          )
            throw Error("Enter a public HTTPS website host.");
          const hosts = focusHosts();
          if (!hosts.includes(parsed.hostname) && hosts.length >= 24)
            throw Error("Use up to 24 websites.");
          if (!hosts.includes(parsed.hostname)) hosts.push(parsed.hostname);
          profile.focusSites = hosts;
          persist();
          refresh();
        } catch (error) {
          notice(error.message);
        }
      };
      for (const host of focusHosts()) {
        const row = el(sites, "div", null, "row focus-site");
        el(row, "span", host);
        const remove = btn(row, "Remove", () => {
          if (focused()) return;
          profile.focusSites = focusHosts().filter((item) => item !== host);
          persist();
          refresh();
        });
        remove.ariaLabel = "Remove " + host + " from Focus websites";
        remove.disabled = focused();
      }
    }
    const taskArea = el(p, "section", null, "my-task-card");
    el(taskArea, "small", "YOUR PLAN");
    el(taskArea, "h2", "Today’s tasks", "task-start");
    if (earlierUnfinished(profile.tasks, day()).length)
      btn(taskArea, "Carry unfinished tasks", () => {
        carryUnfinished(profile.tasks, day());
        persist();
        draw();
        refresh();
      });
    const n = next();
    if (n && !profile.goal)
      btn(taskArea, "Day " + n + " · " + apps.lesson(n), () => go(n));
    const form = el(taskArea, "form", null, "row");
    const input = el(form, "input");
    input.placeholder = "Add a task";
    input.required = true;
    el(form, "button", "Add");
    form.onsubmit = (e) => {
      e.preventDefault();
      addTask(input.value);
      p.querySelector("form input").focus();
    };
    tasks().forEach((task, i) => {
      const r = el(taskArea, "div", null, "row entry");
      const box = el(r, "input");
      box.type = "checkbox";
      box.checked = task.done;
      box.setAttribute("aria-label", "Complete " + task.text);
      box.onchange = () => {
        task.done = box.checked;
        label.style.textDecoration = task.done ? "line-through" : "";
        windows.get("Board")?.panel.refresh?.();
        persist();
        draw();
      };
      const label = el(r, "span", task.text);
      label.style.textDecoration = task.done ? "line-through" : "";
      btn(r, "Edit", () => {
        const text = prompt("Edit task", task.text)?.trim();
        if (!text) return;
        task.text = text.slice(0, 240);
        changed();
      });
      btn(r, "Remove", () => {
        tasks().splice(i, 1);
        persist();
        draw();
        refresh();
      });
    });
    // Put the actions needed for today's session before the longer roadmap,
    // charts and per-app limits. Existing profile data and controls stay put.
    const afterMetrics = row.nextSibling;
    p.insertBefore(taskArea, afterMetrics);
    p.insertBefore(focusArea, afterMetrics);
    overview.trends();
    const ranking = Object.entries(d.usage).sort((a, b) => b[1] - a[1]);
    el(
      p,
      "p",
      ranking.length
        ? "Most time today went to " +
            ranking[0][0] +
            " (" +
            time(ranking[0][1]) +
            "). " +
            (study < used / 2
              ? "Try a short focus session before opening more apps."
              : "Keep your study streak going with the next lesson.")
        : "Open an app to start your first activity chart.",
    );
    el(p, "h2", "App time & daily limits", "limit-start");
    el(
      p,
      "p",
      "Minutes per day, 0 for unlimited. Limits use active time and require tracking.",
    );
    for (const name of apps
      .names()
      .filter((a) => !["Settings", "Me"].includes(a))
      .sort((a, b) => (d.usage[b] || 0) - (d.usage[a] || 0))) {
      const r = el(p, "div", null, "row entry");
      el(r, "strong", name);
      el(r, "span", time(d.usage[name] || 0));
      const type = el(r, "select");
      type.setAttribute("aria-label", name + " category");
      for (const t of ["Study", "Other"]) type.add(new Option(t, t));
      type.value = category(name);
      type.onchange = () => {
        profile.categories[name] = type.value;
        persist();
        refresh();
      };
      const cap = el(r, "input");
      cap.type = "number";
      cap.min = 0;
      cap.max = 1440;
      cap.value = profile.limits[name] || 0;
      cap.setAttribute("aria-label", name + " daily minutes");
      cap.onchange = () => {
        profile.limits[name] = Math.min(
          1440,
          Math.max(0, Math.round(+cap.value)),
        );
        cap.value = profile.limits[name];
        persist();
        block();
      };
    }
    el(p, "h2", "Website activity", "site-start");
    el(
      p,
      "p",
      "Only the foreground tab or player counts. Mark a website to include Browser time there in your study goal. This applies to every page on that domain, including unrelated videos.",
    );
    const sites = new Set([
      ...byTime(d.siteSeconds).map(([name]) => name),
      ...Object.keys(d.sites),
      ...Object.keys(profile.siteLimits),
    ]);
    const seconds = Object.values(d.siteSeconds || {}).reduce(
      (a, b) => a + b,
      0,
    );
    for (const host of sites) {
      const row = el(p, "div", null, "site-time");
      const count = d.sites[host] || 0;
      const length = d.siteSeconds?.[host] || 0;
      el(row, "strong", host);
      el(
        row,
        "span",
        time(length) + " · " + count + (count === 1 ? " launch" : " launches"),
      );
      if (
        Object.hasOwn(d.browserTime || {}, host) ||
        profile.studySites?.includes(host)
      ) {
        const label = el(row, "label", null, "row study-site");
        const box = el(label, "input");
        box.type = "checkbox";
        box.checked = profile.studySites?.includes(host) || false;
        box.setAttribute("aria-label", "Count " + host + " as study");
        el(label, "span", "Count as study");
        box.onchange = () => {
          const sites = new Set(profile.studySites);
          if (box.checked) sites.add(host);
          else sites.delete(host);
          profile.studySites = [...sites];
          persist();
          draw();
          p.tickStats();
          p.refreshWeek?.();
          p.tickGoal?.();
        };
      }
      const limit = el(
        row,
        "label",
        "Minutes per day · 0 unlimited ",
        "site-limit",
      );
      const cap = el(limit, "input");
      cap.type = "number";
      cap.min = 0;
      cap.max = 1440;
      cap.ariaLabel = host + " daily minutes";
      cap.value = Object.hasOwn(profile.siteLimits, host)
        ? profile.siteLimits[host]
        : 0;
      cap.onchange = () => {
        const value = Math.max(0, Math.min(1440, Math.round(+cap.value)));
        if (value) profile.siteLimits[host] = value;
        else delete profile.siteLimits[host];
        cap.value = value;
        persist();
        if (siteBlocked(host))
          for (const w of windows.values())
            if (w.panel.site?.() === host) hide(w, true);
      };
      const meter = el(row, "progress");
      meter.setAttribute("aria-label", host + " share of website time");
      meter.max = seconds || 1;
      meter.value = length;
    }
    if (!sites.size)
      el(
        p,
        "small",
        profile.tracking
          ? "No website activity yet today."
          : "Activity tracking is paused.",
      );
    el(
      p,
      "p",
      "Local tracking counts the foreground Orbit window while active. Pauses after 2 minutes idle except during video playback. Refresh for current totals.",
    );
    btn(p, profile.tracking ? "Pause tracking" : "Resume tracking", () => {
      profile.tracking = !profile.tracking;
      persist();
      refresh();
    });
    btn(p, "Clear activity history", () => {
      if (confirm("Clear time, site counts and website limits?")) {
        profile.siteLimits = {};
        profile.days = {};
        profile.studySites = [];
        persist();
        refresh();
      }
    });
    el(p, "h2", "About me", "profile-start");
    if (profile.goal)
      el(
        p,
        "p",
        [profile.goal.about, profile.goal.aim, profile.goal.path]
          .filter(Boolean)
          .join(" · "),
      );
    const bio = el(p, "textarea");
    bio.placeholder = "Portfolio · write a short bio and project links";
    bio.setAttribute("aria-label", "About me and project links");
    bio.value = profile.bio || "";
    bio.oninput = () => {
      profile.bio = bio.value;
      persist();
    };
    btn(p, "Export profile", () => {
      const a = el(p, "a");
      a.href = URL.createObjectURL(
        new Blob(
          [
            state.name +
              "\n" +
              (profile.goal
                ? [
                    profile.goal.about,
                    profile.goal.aim,
                    profile.goal.path,
                  ].join("\n") + "\n"
                : "") +
              bio.value +
              "\n\nLessons completed\n" +
              state.completed.map((n) => apps.lesson(n)).join("\n"),
          ],
          { type: "text/plain" },
        ),
      );
      a.download = "orbit-profile.txt";
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      a.remove();
    });
  }
  let last = Date.now(),
    active = last,
    date = day();
  for (const event of [
    "pointerdown",
    "pointermove",
    "keydown",
    "wheel",
    "focus",
  ])
    window.addEventListener(event, () => (active = Date.now()));
  setInterval(() => {
    tick();
    windows.get("Me")?.panel.tickGoal?.();
    windows.get("Me")?.panel.tickStats?.();
    const now = Date.now(),
      delta = Math.max(0, Math.min(2, (now - last) / 1000));
    last = now;
    if (day() !== date) {
      date = day();
      draw();
      refresh();
    }
    if (profile.until && !focused()) {
      profile.until = 0;
      notice("Focus complete");
      persist();
      draw();
      refresh();
    }
    const foreground = window.orbitDesktop
      ? window.orbitForeground !== false
      : document.hasFocus();
    if (!profile.tracking || document.hidden || !foreground) return;
    const current = [...windows.values()]
      .filter((w) => !w.hidden)
      .sort((a, b) => +b.style.zIndex - +a.style.zIndex)[0];
    if (!current) return;
    if (current.panel.engaged?.(now)) active = now;
    if (
      now - active > 120000 &&
      current.querySelector("video")?.paused !== false
    )
      return;
    const d = today(),
      name = current.id;
    d.usage[name] = (d.usage[name] || 0) + delta;
    const host = current.panel.site?.();
    if (host) {
      if (name === "Browser") {
        const times = (d.browserTime ??= {});
        times[host] = (Object.hasOwn(times, host) ? times[host] : 0) + delta;
      }
      const counters = (d.siteSeconds ??= {});
      counters[host] =
        (Object.hasOwn(counters, host) ? counters[host] : 0) + delta;
    }
    if (host && siteBlocked(host)) {
      hide(current, true);
      notice("Daily site limit reached for " + host);
    }
    if (focused()) d.focus += delta;
    if (!allowed(name)) {
      block();
      notice("Daily limit reached for " + name);
    }
    persist();
  }, 1000);
  function visit(url) {
    const u = new URL(url);
    if (u.protocol !== "https:" || u.username || u.password)
      throw Error("Enter a secure HTTPS address");
    if (focused() && !(window.orbitFocusPolicy && focusWebsite(u.href)))
      throw Error("This website is not in your Focus list.");
    if (siteBlocked(u.hostname))
      throw Error("Daily site limit reached for " + u.hostname);
    if (profile.tracking) {
      const d = today();
      d.sites[u.hostname] =
        (Object.hasOwn(d.sites, u.hostname) ? d.sites[u.hostname] : 0) + 1;
      persist();
    }
    return u.href;
  }
  function open(url) {
    if (focused() && !(window.orbitFocusPolicy && focusWebsite(url)))
      return notice("This website is not in your Focus list.");
    if (window.orbitDesktop) return launch("Browser")?.openTab(url);
    window.open(visit(url), "_blank", "noopener,noreferrer");
  }
  draw();
  return {
    me,
    allowed,
    focused,
    draw,
    addTask,
    open,
    visit,
    siteBlocked,
    focusHosts,
    focusWebsite,
    today,
    studyTime,
    session,
    tasks,
    changed,
    brief,
    planSummary,
    studyNow,
    passed,
    next,
  };
}
