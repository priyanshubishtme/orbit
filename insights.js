import {
  CircleUserRound,
  Timer,
  ListChecks,
  ChartNoAxesCombined,
  Globe,
  SlidersHorizontal,
  CirclePlay,
  BookOpen,
  Download,
} from "lucide";
import "./insights.css";

export function insights(
  p,
  {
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
  },
) {
  const top = el(p, "section", null, "pulse");
  const intro = el(top, "div");
  const goal = profile.goal;
  el(intro, "small", (goal?.path || "My study space").toUpperCase());
  el(intro, "h1", state.name + "’s day");
  el(
    intro,
    "p",
    goal?.aim || "Choose what you’re working towards and set a daily target.",
  );
  const stats = el(intro, "div", null, "pulse-detail");
  el(
    intro,
    "small",
    "Time is estimated from activity inside Orbit.",
    "tracking-explainer",
  );
  const actions = el(intro, "div", null, "row");
  btn(
    actions,
    goal ? "Study now" : "Set a goal",
    () => (goal ? studyNow() : p.openPlan()),
    CirclePlay,
  );
  btn(actions, "About me", () => p.editPlan(), CircleUserRound);
  const ring = el(top, "div", null, "goal-ring");
  const copy = el(ring, "div");
  const value = el(copy, "strong");
  const label = el(copy, "small");
  const nav = el(p, "div", null, "insight-nav");
  function link(name, icon, target) {
    btn(
      nav,
      name,
      () => {
        const node = target();
        if (!node) return;
        p.scrollTo({
          top:
            p.scrollTop +
            node.getBoundingClientRect().top -
            p.getBoundingClientRect().top -
            nav.offsetHeight -
            10,
          behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
            ? "instant"
            : "smooth",
        });
      },
      icon,
    );
  }
  link("Today", BookOpen, () => top);
  link("Focus", Timer, () => p.querySelector(".focus-start"));
  link("Tasks", ListChecks, () => p.querySelector(".task-start"));
  link("Trends", ChartNoAxesCombined, () => p.querySelector(".trend-start"));
  link("Sites", Globe, () => p.querySelector(".site-start"));
  link("Limits", SlidersHorizontal, () => p.querySelector(".limit-start"));
  link("Profile", CircleUserRound, () => p.querySelector(".profile-start"));
  const week = Array.from(
    { length: 7 },
    (_, i) => profile.days[day(i - 6)] || { usage: {} },
  );
  function update() {
    const seconds = studyTime();
    const ratio = goal
      ? seconds / (60 * goal.minutes)
      : seconds / Math.max(1, total(week.at(-1)));
    ring.style.setProperty("--progress", Math.min(100, 100 * ratio) + "%");
    value.textContent = profile.tracking ? time(seconds) : "Paused";
    label.textContent = goal ? "of " + goal.minutes + " min" : "study today";
    stats.textContent =
      tasks().filter((t) => t.done).length +
      " / " +
      tasks().length +
      " tasks today   ·   " +
      state.completed.length +
      " lessons passed";
  }
  function trends() {
    const trend = el(p, "h2", "Past seven days", "trend-start");
    const key = el(p, "div", null, "row");
    const summary = el(key, "strong");
    const chart = el(p, "div", null, "week");
    const detail = el(p, "div", null, "week-detail");
    const cells = [];
    let last = 6;
    const days = week.map((d, i) => {
      const date = new Date();
      date.setDate(date.getDate() + i - 6);
      const name = date.toLocaleDateString([], { weekday: "short" });
      const b = btn(chart, "", () => {
        last = i;
        paint();
      });
      b.ariaLabel = "Time on " + name;
      const num = el(b, "small");
      const bar = el(b, "div");
      const fill = el(bar, "div");
      el(b, "span", name);
      cells.push({ num, bar, fill, b });
      return name;
    });
    function paint() {
      const sums = week.map(total),
        studied = week.map(studyTime);
      summary.textContent =
        time(studied.reduce((a, b) => a + b)) +
        " studied  ·  " +
        time(sums.reduce((a, b) => a + b)) +
        " active";
      cells.forEach(({ num, bar, fill, b }, i) => {
        num.textContent = time(sums[i]);
        bar.style.height = 4 + (86 * sums[i]) / Math.max(1, ...sums) + "px";
        fill.style.height = (100 * studied[i]) / (sums[i] || 1) + "%";
        b.setAttribute("aria-pressed", String(last === i));
      });
      const d = week[last];
      detail.replaceChildren();
      el(
        detail,
        "strong",
        days[last] +
          "  ·  " +
          time(studied[last]) +
          " study  ·  " +
          time(sums[last] - studied[last]) +
          " other  ·  " +
          time(d.focus || 0) +
          " focus",
      );
      for (const [group, values] of [
        ["Apps", d.usage],
        ["Sites", d.siteSeconds],
      ]) {
        const ranked = Object.entries(values || {})
          .sort((a, b) => b[1] - a[1])
          .slice(0, 3);
        if (ranked.length)
          el(
            detail,
            "div",
            group +
              "   ·   " +
              ranked.map(([k, v]) => k + " " + time(v)).join("   /   "),
          );
      }
    }
    paint();
    p.refreshWeek = paint;
    btn(
      key,
      "Export week",
      () => {
        const a = el(p, "a");
        a.download = "orbit-week-" + day() + ".json";
        a.href = URL.createObjectURL(
          new Blob(
            [
              JSON.stringify(
                week.map((d, i) => ({
                  date: day(i - 6),
                  studySeconds: studyTime(d),
                  ...d,
                })),
                null,
                2,
              ),
            ],
            { type: "application/json" },
          ),
        );
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 2000);
      },
      Download,
    );
  }
  update();
  return { update, trends };
}
