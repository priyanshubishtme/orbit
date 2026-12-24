import { portfolio } from "./portfolio.js";
import { videos } from "./player.js";
import "./path.css";

const days = (from, through) =>
  Array.from({ length: through - from + 1 }, (_, i) => from + i);
const paths = [
  [
    "Front-end development",
    "Build an accessible portfolio and check it on a phone.",
    days(71, 75),
    4,
    "http-server",
  ],
  [
    "Web development",
    "Turn a request into a page your own server can return.",
    [...days(26, 30), ...days(71, 80)],
    4,
    "http-server",
  ],
  [
    "Linux & shell",
    "Read the system, connect commands and write a shell.",
    days(1, 40),
    0,
    "shell",
  ],
  [
    "Python",
    "Turn messy logs into a command-line report.",
    days(81, 90),
    5,
    "grep",
  ],
  [
    "Back-end systems",
    "Implement a key store and exchange messages over TCP.",
    [...days(26, 30), ...days(41, 60)],
    3,
    "redis",
  ],
  [
    "Data science",
    "Start with Python, then build and evaluate models in 12 labs.",
    days(81, 90),
    5,
    "grep",
  ],
  [
    "90-day foundation",
    "Study Linux, then build six small projects.",
    days(1, 90),
    1,
    "shell",
  ],
];

export function progress(state) {
  const goal = state.personal.goal;
  const [name, description, order, video, course] =
    paths.find(([n]) => n === goal?.path) || paths.at(-1);
  const left = order.filter((n) => !state.completed.includes(n));
  return {
    name,
    description,
    order,
    video,
    course,
    next: left[0],
    count: order.length - left.length,
  };
}

export function planner(p, tools) {
  const { el, btn, state, changed } = tools;
  const profile = state.personal;
  const draft = {
    about: "",
    aim: "",
    minutes: 30,
    ...profile.goal,
    tracking: profile.tracking,
  };
  draft.name = state.name;
  const field = (text, key, hint, length = 100) => {
    const label = el(area, "label", text);
    const box = el(label, "input");
    box.maxLength = length;
    box.placeholder = hint;
    box.value = draft[key] || "";
    box.oninput = () => (draft[key] = box.value);
    return box;
  };
  let area;
  function step(i) {
    p.replaceChildren();
    p.scrollTop = 0;
    area = el(p, "section", null, "plan-setup");
    const caption = el(area, "div", null, "row");
    el(caption, "small", "ORBIT   /   MY PLAN   ·   " + (i + 1) + " OF 3");
    btn(caption, "Cancel", tools.back);
    const meter = el(area, "progress");
    meter.max = 3;
    meter.value = i + 1;
    meter.setAttribute("aria-label", "Setup progress");
    const title = el(
      area,
      "h1",
      ["Tell me about yourself", "Choose a path", "Set a daily routine"][i],
    );
    title.tabIndex = -1;
    title.focus();
    if (!i) {
      el(
        area,
        "p",
        "Your answers stay in this workspace and any backups you export. A nickname is enough.",
      );
      field("What should I call you?", "name", "Your name", 32);
      field(
        "What are you working on?",
        "about",
        "For example, my first portfolio",
      );
      field(
        "What do you want to achieve?",
        "aim",
        "For example, build a page I can show in an interview",
      );
    } else if (i === 1) {
      el(
        area,
        "p",
        "You can switch anytime. Completed Linux tests count across paths.",
      );
      const grid = el(area, "div", null, "path-grid");
      for (const [name, description, order] of paths) {
        const card = btn(grid, "", () => {
          draft.path = name;
          for (const other of grid.children)
            other.setAttribute("aria-pressed", String(other === card));
        });
        card.setAttribute("aria-pressed", String(name === draft.path));
        el(card, "strong", name);
        el(card, "span", description);
        el(card, "small", order.length + " lessons");
      }
    } else {
      el(area, "h2", draft.path);
      const minutes = field("Daily study target in minutes", "minutes", "30");
      minutes.type = "number";
      minutes.min = 5;
      minutes.max = 480;
      minutes.step = 1;
      const label = el(area, "label", null, "row");
      const check = el(label, "input");
      check.type = "checkbox";
      check.checked = draft.tracking;
      check.onchange = () => (draft.tracking = check.checked);
      el(label, "span", "Measure my time in Orbit");
      el(
        area,
        "p",
        "Orbit records foreground app time and website domains locally. You can clear history in My day. Pausing also pauses app limits. Lesson progress always saves.",
      );
      el(area, "h2", "Focus and safety");
      el(
        area,
        "p",
        "Choose your study tools and limits in My day. Watch your video first. Starting focus closes Browser tabs and blocks external links inside Orbit. Save any web forms before you start.",
      );
    }
    const error = el(area, "div");
    error.role = "alert";
    const controls = el(area, "div", null, "row");
    if (i) btn(controls, "Back", () => step(i - 1));
    btn(
      controls,
      i === 2 ? "Save my plan" : "Continue",
      () => {
        if (!i && !draft.aim.trim()) {
          error.textContent = "Write a goal to guide your plan.";
          return;
        }
        if (i === 1 && !draft.path) {
          error.textContent = "Choose a path to continue.";
          return;
        }
        if (i !== 2) return step(i + 1);
        const minutes = +draft.minutes;
        if (!Number.isInteger(minutes) || minutes < 5 || minutes > 480) {
          error.textContent = "Enter 5 to 480 whole minutes.";
          return;
        }
        state.name = draft.name.trim() || "Student";
        document.querySelector("#user").textContent = state.name;
        profile.tracking = draft.tracking;
        profile.goal = {
          about: draft.about.trim(),
          aim: draft.aim.trim(),
          path: draft.path,
          minutes,
        };
        changed();
        p.scrollTop = 0;
      },
      null,
      "primary",
    );
  }
  step(0);
}

export function roadmap(p, tools) {
  const {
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
    project,
  } = tools;
  const { goal, tracking } = state.personal;
  p.editPlan = () => planner(p, tools);
  p.openPlan = () => {
    if (!goal) return planner(p, tools);
    panel.open = true;
    panel.scrollIntoView({ block: "start" });
  };
  if (!goal) {
    btn(p, "Choose my goals and learning path", p.openPlan, null, "primary");
    return;
  }
  const { name, description, order, count, next, video, course } =
    progress(state);
  const panel = el(p, "details", null, "my-path");
  panel.open = true;
  el(
    panel,
    "summary",
    name + "   ·   " + count + " of " + order.length + " passed",
  );
  if (goal.about) el(panel, "small", goal.about);
  el(panel, "h2", goal.aim);
  if (
    ["Data science", "Web development", "Front-end development"].includes(name)
  ) {
    const science = name === "Data science";
    const passed = (state.labPasses || []).filter((n) =>
      science ? n.startsWith("science_") : n.endsWith(".html"),
    ).length;
    btn(
      panel,
      science
        ? "Data science labs · " + passed + "/12"
        : "Web projects · " + passed + "/10",
      () => tools.studios(science ? name : "Web development"),
    );
  }
  const minutes = goal.minutes;
  const label = el(panel, "span");
  const meter = el(panel, "progress");
  meter.max = minutes * 60;
  meter.setAttribute("aria-label", "Study time today");
  function update() {
    if (!panel.isConnected) return;
    const seconds = studyTime();
    label.textContent = tracking
      ? time(seconds) +
        " of " +
        minutes +
        " min today · " +
        (seconds >= minutes * 60
          ? "Goal reached"
          : Math.ceil(minutes - seconds / 60) + " min left")
      : "Time tracking paused";
    meter.hidden = !tracking;
    meter.value = seconds;
  }
  p.tickGoal = update;
  update();
  el(panel, "p", description);
  const actions = el(panel, "div", null, "row");
  if (next) {
    const text = "Day " + next + " · " + apps.lesson(next);
    btn(actions, "Continue · " + text, () => go(next), null, "primary");
    const task = btn(actions, "Add to today", () => {
      if (!tasks().some((t) => t.text === text)) addTask(text);
    });
    if (tasks().some((t) => t.text === text)) {
      task.disabled = true;
      task.textContent = "In today’s tasks";
    }
  }
  const stages = el(panel, "details");
  el(stages, "summary", "Lesson checklist");
  for (const n of order)
    btn(
      stages,
      (state.completed.includes(n) ? "✓ " : "") +
        "Day " +
        n +
        " · " +
        apps.lesson(n),
      () => go(n),
    );
  if (course === "http-server") portfolio(panel, tools);
  el(panel, "h3", "A session with Nora");
  const [title, id, author] = videos[video];
  el(
    panel,
    "p",
    "1. Watch a short section of " +
      title +
      " by " +
      author +
      ". Pause and write down one prediction you can test.",
  );
  if (!focused())
    btn(panel, "YouTube + Notes", () => {
      if (window.orbitDesktop) {
        if (!launch("Browser")) return;
        open("https://www.youtube.com/watch?v=" + id);
        tools.studySplit("Browser");
      } else {
        const player = launch("Player");
        if (!player) return;
        player.playYoutube(id);
        tools.studySplit("Player");
      }
    });
  el(
    panel,
    "p",
    "2. Open the lesson, save your attempt in Editor and run its Linux tests. Explain a failing case before you change the code.",
  );
  el(
    panel,
    "p",
    "3. Practice on a larger project. Start with one small stage. Mark a review only after you can explain what changed.",
  );
  btn(panel, "CodeCrafters · " + course, () => project(course));
  const prompt = el(panel, "details");
  el(prompt, "summary", "Practice with Codex");
  el(
    prompt,
    "p",
    "Try this prompt with your own project in Codex. Check the changes and run the suggested test yourself. Leave private data out.",
  );
  el(
    prompt,
    "blockquote",
    "I’m working on " +
      (next ? apps.lesson(next) : name) +
      ". Ask me to explain my approach. Give me one boundary case, wait for my prediction, then help me write a small test without giving away the solution.",
  );
  const edit = el(panel, "div", null, "row");
  btn(edit, "Edit my plan", () => planner(p, tools));
  btn(edit, "Remove plan", () => {
    if (
      confirm(
        "Remove this goal and plan? Your name, history and lesson progress will stay.",
      )
    ) {
      delete state.personal.goal;
      changedPlan();
    }
  });
  function changedPlan() {
    p.tickGoal = null;
    tools.changed();
  }
}
