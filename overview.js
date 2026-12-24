import {
  BookOpen,
  ChevronDown,
  Cpu,
  FilePen,
  MessageCircle,
  Leaf,
  X,
  GraduationCap,
  Timer,
  ArrowUpRight,
  Monitor,
  Play,
  createElement,
} from "lucide";
import { online, request } from "./machine.js";
import "./overview.css";
const minute = (seconds) =>
  seconds > 0 && seconds < 60 ? "<1 min" : Math.floor(seconds / 60) + " min";
export function overview(
  { state, el, btn, launch, persist, windows, live, apps, studySplit },
  me,
  economical,
  refreshDesk,
) {
  const logo = document.querySelector("#orbit-menu");
  logo.append(createElement(ChevronDown));
  logo.title = "Overview · Alt+Shift+M";
  const sheet = el(document.body, "dialog", null, "orbit-overview");
  sheet.ariaLabel = "Orbit overview";
  logo.ariaExpanded = "false";
  sheet.onclose = () => (logo.ariaExpanded = "false");
  sheet.onclick = (e) => {
    if (e.target !== sheet) return;
    const rect = sheet.getBoundingClientRect();
    if (
      e.clientX < rect.left ||
      e.clientX > rect.right ||
      e.clientY < rect.top ||
      e.clientY > rect.bottom
    )
      sheet.close();
  };
  function show() {
    if (sheet.open) return sheet.close();
    sheet.replaceChildren();
    const top = el(sheet, "div", null, "row");
    const mark = el(top, "img");
    mark.src = "/orbit.svg";
    mark.alt = "";
    const title = el(top, "div");
    el(title, "small", "ORBIT   /   TODAY");
    el(title, "h2", state.name + "'s workspace");
    btn(top, "", () => sheet.close(), X).ariaLabel = "Close overview";
    const profile = state.personal;
    const goal = profile.goal?.minutes;
    const seconds = me.studyTime();
    const progress = el(sheet, "div", null, "overview-metrics");
    for (const [value, label] of [
      [
        profile.tracking ? minute(seconds) : "Paused",
        goal ? "of " + goal + " min study" : "Study time",
      ],
      [profile.tracking ? minute(me.today().focus) : "Paused", "Active focus"],
      [
        me.tasks().filter((t) => t.done).length + " / " + me.tasks().length,
        "Tasks done",
      ],
    ]) {
      const cell = el(progress, "div");
      el(cell, "strong", value);
      el(cell, "small", label);
    }
    if (goal && profile.tracking) {
      const bar = el(progress, "progress");
      bar.max = goal * 60;
      bar.value = seconds;
      bar.ariaLabel = "Daily study goal";
    }
    const action = (parent, label, callback, icon, cls) =>
      btn(
        parent,
        label,
        () => {
          sheet.close();
          return callback();
        },
        icon,
        cls,
      );
    const n = me.next();
    const lesson = action(
      sheet,
      "",
      () => me.studyNow(),
      GraduationCap,
      "overview-next",
    );
    const body = el(lesson, "span");
    el(
      body,
      "small",
      n ? "DAY " + n + "   /   OPEN WITH NOTES" : "YOUR LEARNING PATH",
    );
    el(body, "strong", n ? apps.lesson(n) : "Explore your next project");
    lesson.ariaLabel = "Resume study";
    lesson.append(createElement(ArrowUpRight));
    const presets = el(sheet, "div", null, "overview-tools");
    for (const [name, label, icon] of [
      ["Player", "Watch & write", Play],
      ["Editor", "Code & write", FilePen],
      ["Browser", "Read & write", BookOpen],
      ["Me", "My goals", Timer],
    ]) {
      if (!me.allowed(name) || (name !== "Me" && !me.allowed("Notes")))
        continue;
      action(
        presets,
        label,
        () => {
          if (!launch(name)) return;
          if (name === "Me") return windows.get("Me").panel.openPlan?.();
          studySplit(name);
        },
        icon,
      );
    }
    const info = el(sheet, "div", null, "overview-machine");
    const system = action(info, "", () => launch("Settings")?.system(), Cpu);
    const detail = el(system, "span");
    el(detail, "strong", live.engine + " · " + live.ram + " MiB");
    const status = el(
      detail,
      "small",
      document.querySelector("#status").textContent,
    );
    if (online)
      request("monitor")
        .then((m) => {
          status.textContent = m.free + " MiB free in Linux";
        })
        .catch(() => (status.textContent = "Check Terminal"));
    const low = btn(
      info,
      "Reduce effects",
      () => {
        state.lowPower = !economical();
        persist();
        refreshDesk();
        low.ariaPressed = String(economical());
        const setting = document.querySelector(
          "#Settings [data-setting=lowPower]",
        );
        if (setting) setting.checked = economical();
      },
      Leaf,
    );
    low.ariaPressed = String(economical());
    if (!me.focused()) {
      const links = el(sheet, "div", null, "row overview-links");
      action(
        links,
        "Setup guide",
        () => me.open("https://priyanshubishtme.github.io/orbit/#install"),
        Monitor,
      );
      action(
        links,
        "Share feedback",
        () => me.open("https://priyanshubishtme.github.io/orbit/#feedback"),
        MessageCircle,
      );
    }
    logo.ariaExpanded = "true";
    sheet.showModal();
  }
  logo.onclick = show;
  window.addEventListener(
    "keydown",
    (e) => {
      if (e.altKey && e.shiftKey && e.code === "KeyM" && !e.repeat) {
        e.preventDefault();
        show();
      }
    },
    { capture: true },
  );
}
