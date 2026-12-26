import { BookOpen, CirclePlay, PackagePlus, ChartColumn } from "lucide";
import "./companion.css";

import mascot from "./nora-orbit.png";
function nori() {
  const img = new Image();
  img.src = mascot;
  img.alt = "";
  img.className = "nori";
  return img;
}

export function companion({ el, btn, launch, state, windows, hide }, me) {
  const desk = document.querySelector(".desktop");
  const call = btn(
    desk,
    "",
    () => {
      if (me.focused() || !me.allowed("Assistant")) return launch("Me");
      const panel = launch("Assistant");
      panel?.querySelector("form input")?.focus();
    },
    null,
    "summon",
  );
  const bubble = el(call, "span");
  call.append(nori());
  const update = () => {
    bubble.textContent = me.focused()
      ? "See my focus time"
      : state.personal.goal
        ? "Study with Nora"
        : "Hi, I’m Nora. Let’s get started";
    call.title = me.focused() ? "My day" : "Talk to Nora";
  };
  update();
  window.addEventListener("orbit:plan", update);
  const key = (e) => {
    if (!e.altKey || e.ctrlKey || e.key.toLowerCase() !== "o") return;
    e.preventDefault();
    const w = windows.get("Assistant");
    if (w && !w.hidden && w.classList.contains("active")) hide(w);
    else call.click();
  };
  window.addEventListener("keydown", key);
}

export function introduce(p, { el, btn, launch, state, windows }, me) {
  const hero = el(p, "div", null, "nori-welcome");
  hero.append(nori());
  const greeting = el(hero, "div");
  el(greeting, "small", "NORA   /   ORBIT ASSISTANT");
  const title = el(greeting, "h1");
  const message = el(greeting, "div");
  const choices = el(p, "div", null, "nori-choices");
  const path = btn(
    choices,
    "Set my goals",
    () => launch("Me")?.openPlan(),
    BookOpen,
  );
  btn(choices, "My progress", () => launch("Me"), ChartColumn);
  btn(
    choices,
    "YouTube",
    () =>
      window.orbitDesktop
        ? me.open("https://www.youtube.com/")
        : launch("Player"),
    CirclePlay,
  );
  btn(choices, "Add apps", () => launch("Store"), PackagePlus);
  const start = btn(p, "", () => me.studyNow(), null, "nori-start");
  const update = () => {
    start.hidden = !state.personal.goal || !me.next();
    if (!start.hidden) {
      start.replaceChildren("Study now · Day " + me.next() + " with Notes");
      start.title = "Add today’s lesson to My day and open Notes beside it";
    }
    path.lastChild.textContent = state.personal.goal
      ? "Study path"
      : "Set my goals";
    const name = state.name === "Student" ? "" : ", " + state.name;
    title.textContent = "Hi" + name + "!";
    message.textContent = state.personal.goal
      ? me.planSummary?.() || state.personal.goal.aim
      : "I’m Nora. Let’s choose a goal, or tell me what to open.";
  };
  update();
  const signal = windows.get("Assistant").controller.signal;
  window.addEventListener("orbit:plan", update, { signal });
  p.refreshGuide = update;
  return hero;
}
