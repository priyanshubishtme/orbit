import { BookOpen, CirclePlay, PackagePlus, ChartColumn } from "lucide";
import "./companion.css";

// Each instance has its own gradient IDs. No page text enters the SVG.
let serial = 0;
function nori() {
  const figure = document.createElement("span");
  figure.className = "nori";
  figure.setAttribute("aria-hidden", "true");
  const k = "nori" + ++serial;
  figure.innerHTML = `<svg viewBox="0 0 126 138" fill="none">
    <defs>
      <linearGradient id="${k}shell" x2=".36" y2="1">
        <stop stop-color="#fff"/><stop offset=".64" stop-color="#e5efff"/><stop offset="1" stop-color="#8e9bc6"/>
      </linearGradient>
      <linearGradient id="${k}glass" x2=".27" y2="1">
        <stop stop-color="#354679"/><stop offset=".64" stop-color="#141837"/><stop offset="1" stop-color="#29204e"/>
      </linearGradient>
      <linearGradient id="${k}gold">
        <stop stop-color="#ffa064"/><stop offset=".56" stop-color="#fff6bc"/><stop offset="1" stop-color="#ffaf76"/>
      </linearGradient>
    </defs>
    <ellipse cx="63" cy="132" rx="26" ry="3" fill="#c2efff" opacity=".35"/>
    <g class="float">
      <path d="M56 112L63 129L70 112" fill="#70f7eb"/>
      <path d="M49 108Q63 115 77 108L74 116Q63 120 52 116Z" fill="#394678"/>
      <path d="M43 80Q32 91 46 109Q62 119 80 109Q94 90 82 80" fill="url(#${k}shell)"/>
      <path d="M38 84Q16 92 23 106Q31 112 42 91" fill="url(#${k}shell)"/>
      <path class="arm" d="M86 87Q109 91 110 73Q104 65 87 79" fill="url(#${k}shell)"/>
      <circle cx="63" cy="100" r="7" fill="#484f80"/>
      <circle cx="63" cy="100" r="4" fill="#77ffed"/>
      <g class="helmet">
        <path d="M59 25L52 10" stroke="#dfeaff" stroke-width="4"/>
        <circle cx="51" cy="9" r="6" fill="#ffca7e"/>
        <rect x="10" y="43" width="106" height="27" rx="11" fill="#848db9"/>
        <rect x="17" y="19" width="92" height="71" rx="35" fill="url(#${k}shell)"/>
        <rect x="25" y="29" width="76" height="52" rx="26" fill="url(#${k}glass)"/>
        <path d="M34 49Q38 36 54 36" stroke="#7c93d7" stroke-width="3" stroke-linecap="round"/>
        <g class="eyes" fill="#96fff3">
          <rect x="45" y="47" width="8" height="15" rx="4"/>
          <rect x="73" y="47" width="8" height="15" rx="4"/>
        </g>
        <path d="M58 63Q63 69 68 63" stroke="#97fff2" stroke-width="3" stroke-linecap="round"/>
        <path d="M19 59C-43 96 108 85 121 48Q122 42 107 42" stroke="url(#${k}gold)" stroke-width="4" stroke-linecap="round"/>
        <path d="M26 31L29 39L36 41L29 44L26 52L23 44L16 41L23 39Z" fill="#fff"/>
      </g>
    </g></svg>`;
  return figure;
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
        ? "Study with Nori"
        : "Hi, I’m Nori. Let’s get started";
    call.title = me.focused() ? "My day" : "Talk to Nori";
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
  el(greeting, "small", "NORI   /   ORBIT ASSISTANT");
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
      : "I’m Nori. Let’s choose a goal, or tell me what to open.";
  };
  update();
  const signal = windows.get("Assistant").controller.signal;
  window.addEventListener("orbit:plan", update, { signal });
  p.refreshGuide = update;
  return hero;
}
