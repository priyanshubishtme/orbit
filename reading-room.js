import {
  ArrowLeft,
  Globe,
  NotebookPen,
  Check,
  GraduationCap,
  Terminal,
  Code,
  ChartNoAxesCombined,
  PanelsTopLeft,
} from "lucide";
import "./reading-room.css";

const sources = [
  [
    "Web",
    "Landing page studio",
    "The Odin Project",
    "https://www.theodinproject.com/lessons/foundations-landing-page",
    PanelsTopLeft,
    "Sketch a landing page for a course you wish existed. Build a hero, a syllabus and a sign-up link. Check the layout at 360 pixels and again on desktop.",
  ],
  [
    "Web",
    "Accessible websites",
    "MDN Curriculum",
    "https://developer.mozilla.org/en-US/docs/Learn_web_development",
    Globe,
    "Make a two-field registration form. Label each control and complete it using only Tab, arrows and Enter. Document the focus order.",
  ],
  [
    "Systems",
    "Tools beyond the shell",
    "MIT · The Missing Semester",
    "https://missing.csail.mit.edu/",
    Terminal,
    "Take five filenames from a directory and count each file extension. Compare your pipeline with a short Python version. Test one filename containing spaces.",
  ],
  [
    "Systems",
    "Build a real service",
    "CodeCrafters · project catalog",
    "https://app.codecrafters.io/catalog",
    Code,
    "Sketch a protocol for a key-value store with GET and SET. List three broken requests, then use Orbit’s Redis project to test your parser.",
  ],
  [
    "Python",
    "From scripts to functions",
    "Harvard · CS50P",
    "https://cs50.harvard.edu/python/",
    GraduationCap,
    "Create a study-time converter. Reject negative minutes and check 0, 59, 60 and 61. Move the conversion into a function with repeatable tests.",
  ],
  [
    "Data",
    "Explore a dataset",
    "Kaggle Learn · Pandas",
    "https://www.kaggle.com/learn/pandas",
    ChartNoAxesCombined,
    "Use a CSV with date, subject and minutes. Compare the mean to the median. Which changes more if you add a five-hour session? Explain why.",
  ],
  [
    "Data",
    "Test a prediction",
    "An Introduction to Statistical Learning",
    "https://www.statlearning.com/",
    ChartNoAxesCombined,
    "Write a baseline that predicts the last recorded value. Keep the final week separate and compute its mean absolute error. Explain one way future data could leak into training.",
  ],
];
export function readingRoom(p, tools, back, note) {
  const { el, btn, openSite, state, persist } = tools;
  p.replaceChildren();
  const area = el(p, "article", null, "reading-room");
  const head = el(area, "div", null, "row");
  btn(head, "Back to Academy", back, ArrowLeft);
  const progress = el(head, "small");
  el(area, "h1", "Study library");
  el(
    area,
    "p",
    "Pair a teacher’s material with an Orbit exercise. External sites may require an account. CodeCrafters also offers paid stages.",
  );
  const filters = el(area, "div", null, "row shelf-filter");
  const search = el(filters, "input");
  search.type = "search";
  search.ariaLabel = search.placeholder = "Find a teacher or subject";
  const cards = el(area, "div", null, "source-grid");
  const done = new Set(Array.isArray(state.sourceWork) ? state.sourceWork : []);
  const subjects = new Map();
  let active = "All";
  for (const name of new Set(["All", ...sources.map((s) => s[0])])) {
    subjects.set(
      name,
      btn(filters, name, () => {
        active = name;
        draw();
      }),
    );
  }
  search.oninput = draw;
  function draw() {
    cards.replaceChildren();
    progress.textContent =
      sources.filter((s) => done.has(s[1])).length +
      " / " +
      sources.length +
      " exercises";
    for (const [key, b] of subjects) b.ariaPressed = String(key === active);
    for (const [topic, title, credit, url, icon, task] of sources) {
      if (active !== "All" && active !== topic) continue;
      if (
        ![topic, title, credit, task]
          .join(" ")
          .toLowerCase()
          .includes(search.value.toLowerCase().trim())
      )
        continue;
      const item = el(cards, "div", null, "source-card");
      const row = el(item, "div", null, "row");
      el(row, "small", topic.toUpperCase());
      const check = btn(
        row,
        done.has(title) ? "Completed" : "Mark done",
        () => {
          if (done.has(title)) done.delete(title);
          else done.add(title);
          state.sourceWork = Array.from(done);
          persist();
          draw();
        },
        Check,
      );
      check.ariaPressed = String(done.has(title));
      el(item, "h2", title);
      el(item, "small", credit);
      el(item, "p", task);
      const actions = el(item, "div", null, "row");
      btn(actions, "Study", () => openSite(url), icon, "primary");
      btn(
        actions,
        "Take notes",
        () =>
          note(
            title,
            credit +
              "\n" +
              url +
              "\n\n## Exercise\n" +
              task +
              "\n\n## My solution\n",
          ),
        NotebookPen,
      );
    }
    if (!cards.childElementCount)
      el(cards, "p", "No matches. Try another subject or clear your search.");
  }
  draw();
}
