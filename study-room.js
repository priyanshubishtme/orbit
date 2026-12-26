import {
  NotebookPen,
  BookOpen,
  Trash2,
  Palette,
  Play,
  Square,
  ListChecks,
  CircleUserRound,
  Keyboard,
  Layers,
  Flower2,
  LampDesk,
  BookOpenText,
  RotateCcw,
} from "lucide";
import "./study-room.css";
import { roomPeer } from "./room-peer.js";
import { roomWalk } from "./room-walk.js";

// The room shares task and focus state with Me. Partner messages are opt-in.
export function studyRoom(
  p,
  { el, btn, state, persist, launch, windows, notice },
  me,
) {
  const profile = state.personal;
  if (
    !profile.room ||
    typeof profile.room !== "object" ||
    Array.isArray(profile.room)
  )
    profile.room = { scene: "dusk", vision: [] };
  const saved = profile.room;
  let drawRoom = () => {};
  if (!["dusk", "forest", "daylight"].includes(saved.scene))
    saved.scene = "dusk";
  saved.vision = Array.isArray(saved.vision)
    ? saved.vision
        .filter((value) => typeof value === "string")
        .slice(0, 8)
        .map((value) => value.slice(0, 120))
    : [];
  const signal = windows.get("Study room").controller.signal;
  const root = el(p, "div", null, "study-room");
  const scene = el(root, "section", null, "room-scene");
  const head = el(scene, "div", null, "row room-head");
  const identity = el(head, "div");
  el(identity, "small", "YOUR STUDY ROOM");
  el(identity, "h1", "A little space to make progress.");
  const options = el(head, "details", null, "room-options");
  el(options, "summary", "Change scenery");
  const scenery = el(options, "div");
  for (const [key, label] of [
    ["dusk", "Dusk"],
    ["forest", "Forest"],
    ["daylight", "Daylight"],
  ]) {
    const b = btn(
      scenery,
      label,
      () => {
        saved.scene = key;
        persist();
        paintScene();
      },
      Palette,
    );
    b.dataset.scene = key;
  }
  function paintScene() {
    scene.dataset.scene = saved.scene;
    for (const button of scenery.children)
      button.setAttribute(
        "aria-pressed",
        String(button.dataset.scene === saved.scene),
      );
    drawRoom();
  }
  paintScene();
  const sceneBody = el(scene, "div", null, "room-scene-body");
  const countdown = el(sceneBody, "div", null, "room-timer");
  el(countdown, "small", "FOCUS SESSION");
  const clock = el(countdown, "strong");
  const clockInfo = el(countdown, "span");
  const controls = el(countdown, "div", null, "row room-controls");
  const minutes = el(controls, "select");
  minutes.ariaLabel = "Session length";
  for (const n of [15, 25, 50])
    minutes.add(new Option(n + " minutes", String(n)));
  minutes.value = String(
    [15, 25, 50].includes(profile.sprint) ? profile.sprint : 25,
  );
  const start = btn(
    controls,
    "Start focus",
    () => {
      me.session(Number(minutes.value));
      refresh();
    },
    Play,
    "primary",
  );
  const stop = btn(
    controls,
    "End focus",
    () => {
      me.session();
      refresh();
    },
    Square,
  );
  const sceneNote = el(sceneBody, "div", null, "room-note");
  el(sceneNote, "small", "A NOTE TO YOURSELF");
  const motto = el(sceneNote, "p");
  const desk = el(scene, "div", null, "room-desk");
  desk.setAttribute("aria-hidden", "true");
  desk.innerHTML =
    '<span class="room-plant">✳</span><span class="room-books"></span><span class="room-lamp"></span>';
  const studio = el(root, "section", null, "room-studio room-panel");
  const studioHead = el(studio, "div", null, "row room-panel-title");
  el(studioHead, "h2", "Decorate your desk");
  btn(studioHead, "Reset arrangement", () => {
    saved.decor = {};
    positionAll();
    persist();
  }, RotateCcw);
  el(studio, "p", "Drag an item or use arrow keys to move it. Your arrangement stays on this device.");
  const surface = el(studio, "div", null, "room-surface");
  surface.ariaLabel = "Desk decoration area";
  const defaults = { plant: [18, 38], lamp: [52, 38], books: [80, 38] };
  if (!saved.decor || typeof saved.decor !== "object" || Array.isArray(saved.decor)) saved.decor = {};
  const objects = [];
  const clamp = (value) => Math.max(8, Math.min(92, value));
  for (const [id, label, icon] of [["plant", "Plant", Flower2], ["lamp", "Lamp", LampDesk], ["books", "Books", BookOpenText]]) {
    const item = btn(surface, label, () => {}, icon);
    item.classList.add("room-object");
    item.dataset.object = id;
    item.ariaLabel = label + ": drag or use arrow keys to move";
    const old = saved.decor[id];
    if (!Array.isArray(old) || old.length !== 2 || !old.every(Number.isFinite)) saved.decor[id] = [...defaults[id]];
    else saved.decor[id] = old.map(clamp);
    const move = (x, y) => {
      saved.decor[id] = [clamp(x), clamp(y)];
      item.style.left = saved.decor[id][0] + "%";
      item.style.top = saved.decor[id][1] + "%";
      drawRoom();
    };
    objects.push(() => move(...(saved.decor[id] || (saved.decor[id] = [...defaults[id]]))));
    item.onkeydown = (event) => {
      const delta = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[event.key];
      if (!delta) return;
      event.preventDefault();
      move(saved.decor[id][0] + delta[0], saved.decor[id][1] + delta[1]);
      persist();
    };
    item.onpointerdown = (event) => {
      if (event.button !== 0) return;
      item.setPointerCapture(event.pointerId);
      const follow = (e) => {
        const box = surface.getBoundingClientRect();
        if (box.width && box.height) move((e.clientX - box.left) / box.width * 100, (e.clientY - box.top) / box.height * 100);
      };
      item.onpointermove = follow;
      item.onpointerup = item.onpointercancel = () => { item.onpointermove = null; persist(); };
    };
  }
  function positionAll() { for (const position of objects) position(); }
  positionAll();
  drawRoom = roomWalk(root, { el, btn, signal }, () => saved);
  const layout = el(root, "div", null, "room-grid");
  const today = el(layout, "section", null, "room-panel");
  const title = el(today, "div", null, "row room-panel-title");
  el(title, "h2", "Today’s plan");
  const taskCount = el(title, "small");
  const milestone = el(today, "p", "", "room-milestone");
  milestone.setAttribute("role", "status");
  const taskList = el(today, "div", null, "room-tasks");
  const taskForm = el(today, "form", null, "row room-task-form");
  const input = el(taskForm, "input");
  input.placeholder = "A small next step";
  input.ariaLabel = "New study task";
  input.maxLength = 240;
  input.required = true;
  const add = el(taskForm, "button", "Add", "primary");
  add.type = "submit";
  taskForm.onsubmit = (event) => {
    event.preventDefault();
    if (!input.value.trim()) return;
    me.addTask(input.value);
    input.value = "";
    refresh();
    input.focus();
  };
  const quick = el(today, "div", null, "row room-quick");
  btn(quick, "Next lesson", () => me.studyNow(), BookOpen);
  btn(quick, "Notes", () => launch("Notes"), NotebookPen);
  btn(quick, "My day", () => launch("Me"), ListChecks);
  btn(quick, "About me", () => launch("Me")?.editPlan?.(), CircleUserRound);
  if (state.apps.includes("Keys"))
    btn(quick, "Typing practice", () => launch("Keys"), Keyboard);
  if (state.apps.includes("Flashcards"))
    btn(quick, "Flashcards", () => launch("Flashcards"), Layers);
  const board = el(layout, "section", null, "room-panel room-vision");
  const boardTitle = el(board, "div", null, "row room-panel-title");
  el(boardTitle, "h2", "Vision board");
  el(boardTitle, "small", "ONLY ON THIS DEVICE");
  el(board, "p", "Keep a few reminders of what you want to learn.");
  const notes = el(board, "div", null, "room-notes");
  const visionForm = el(board, "form", null, "row room-vision-form");
  const visionInput = el(visionForm, "input");
  visionInput.placeholder = "Add a goal or idea";
  visionInput.ariaLabel = "Vision board idea";
  visionInput.maxLength = 120;
  visionInput.required = true;
  const addVision = el(visionForm, "button", "Add", "primary");
  addVision.type = "submit";
  visionForm.onsubmit = (event) => {
    event.preventDefault();
    const value = visionInput.value.trim();
    if (!value) return;
    if (saved.vision.length >= 8)
      return visionInput.setCustomValidity(
        "Remove an idea before adding another.",
      );
    visionInput.setCustomValidity("");
    saved.vision.push(value);
    visionInput.value = "";
    persist();
    refresh();
    visionInput.focus();
  };
  visionInput.oninput = () => visionInput.setCustomValidity("");
  roomPeer(root, {
    el, btn, signal, notice,
    focusMinutes: () => profile.tracking ? Math.floor((me.today().focus || 0) / 60) : null,
  });
  const bottom = el(root, "div", null, "room-privacy");
  el(
    bottom,
    "span",
    "Your room, tasks and activity stay on this device. Partner messages and optional voice are sent only after you connect. Focus restrictions apply inside Orbit.",
  );
  function refresh() {
    const active = me.focused(),
      remaining = Math.max(0, Math.ceil((profile.until - Date.now()) / 1000));
    clock.textContent = active
      ? Math.floor(remaining / 60) +
        ":" +
        String(remaining % 60).padStart(2, "0")
      : minutes.value + ":00";
    clockInfo.textContent = active
      ? "Focus is running in Orbit"
      : "Choose a length and begin when you’re ready";
    minutes.hidden = start.hidden = active;
    stop.hidden = !active;
    motto.textContent =
      profile.goal?.aim || "One useful step is enough for today.";
    taskList.replaceChildren();
    const tasks = me.tasks();
    const done = tasks.filter((task) => task.done).length;
    taskCount.textContent = done + " / " + tasks.length + " done";
    milestone.hidden = !tasks.length || done !== tasks.length;
    milestone.textContent = milestone.hidden
      ? ""
      : "Today’s plan complete · " + done + (done === 1 ? " step" : " steps");
    if (!tasks.length)
      el(taskList, "p", "Add a task or choose your next lesson.", "room-empty");
    tasks.forEach((task) => {
      const label = el(taskList, "label", null, "room-task");
      const check = el(label, "input");
      check.type = "checkbox";
      check.checked = task.done;
      check.ariaLabel = "Complete " + task.text;
      check.onchange = () => {
        task.done = check.checked;
        me.changed();
        refresh();
      };
      el(label, "span", task.text);
    });
    notes.replaceChildren();
    if (!saved.vision.length)
      el(notes, "p", "What are you working towards?", "room-empty");
    saved.vision.forEach((text, index) => {
      const card = el(notes, "div", null, "room-vision-note");
      el(card, "span", text);
      const remove = btn(
        card,
        "",
        () => {
          saved.vision.splice(index, 1);
          persist();
          refresh();
        },
        Trash2,
      );
      remove.ariaLabel = "Remove idea " + text;
    });
  }
  minutes.onchange = refresh;
  const tick = setInterval(() => {
    if (p.isConnected && !windows.get("Study room")?.hidden) refreshClock();
  }, 1000);
  function refreshClock() {
    const active = me.focused(),
      remaining = Math.max(0, Math.ceil((profile.until - Date.now()) / 1000));
    clock.textContent = active
      ? Math.floor(remaining / 60) +
        ":" +
        String(remaining % 60).padStart(2, "0")
      : minutes.value + ":00";
    if (active === stop.hidden) refresh();
  }
  window.addEventListener("orbit:plan", refresh, { signal });
  signal.addEventListener("abort", () => clearInterval(tick), { once: true });
  refresh();
}
