import { science } from "./science.js";
import { webProjects } from "./web-projects.js";
import { contents } from "./guide.js";
import { request, save } from "./machine.js";
import {
  ArrowLeft,
  ChartColumn,
  PanelsTopLeft,
  CodeXml,
  Play,
  NotebookPen,
  Check,
  ArrowRight,
  GraduationCap,
} from "lucide";
import "./studios.css";

export function studios(p, tools, me, back, topic) {
  const { el, btn, launch, edit, state, windows, persist, notice, live, go } =
    tools;
  const done = (state.labPasses ??= []);
  const days = (state.webSteps ??= []);
  const tracks = [
    [
      "Data science",
      science,
      "12 weekly labs",
      "From a median baseline to a model report. Work with tiny datasets in Python and check your answers inside Linux.",
      ChartColumn,
    ],
    [
      "Web development",
      webProjects,
      "100 practice days",
      "Build ten small websites. Follow a checklist for each, preview it on a phone-sized canvas, then check its HTML in Linux.",
      PanelsTopLeft,
    ],
  ];
  function home() {
    p.replaceChildren();
    const shell = el(p, "article", null, "studio-home");
    btn(shell, "Core lessons", back, ArrowLeft);
    el(shell, "h1", "Project paths");
    el(
      shell,
      "p",
      "Use these alongside your 90-day foundation. Your work stays in Linux Home.",
    );
    const grid = el(shell, "div", null, "studio-grid");
    for (const [name, items, sub, text, icon] of tracks) {
      const card = el(grid, "section");
      el(card, "small", sub.toUpperCase());
      el(card, "h2", name);
      el(card, "p", text);
      const n = items.filter((l) => done.includes(l.filename)).length;
      const r = el(card, "progress");
      r.max = items.length;
      r.value = n;
      r.ariaLabel = name + " checks passed";
      el(card, "p", n + " of " + items.length + " checks passed");
      btn(
        card,
        n ? "Continue " + name : "Start " + name,
        () => open(name),
        icon,
      );
    }
    el(shell, "h2", "Keep learning");
    const resources = el(shell, "div", null, "row");
    for (const [label, url] of [
      ["DataCamp", "https://www.datacamp.com/"],
      ["Master.dev", "https://master.dev/"],
      ["MDN curriculum", "https://developer.mozilla.org/en-US/curriculum/"],
      [
        "Google ML course",
        "https://developers.google.com/machine-learning/crash-course",
      ],
    ]) {
      btn(resources, label, () => me.open(url), GraduationCap);
    }
    el(
      shell,
      "p",
      "External courses may require an account or payment. On Windows, press F11 in Browser to study full screen.",
    );
  }
  function open(name, chosen) {
    const [, items, sub] = tracks.find((t) => t[0] === name);
    const web = items === webProjects;
    const first = items.findIndex((l) => !done.includes(l.filename));
    const i = chosen ?? Math.max(0, first);
    const l = items[i];
    p.replaceChildren();
    const side = contents(p, el, btn, name);
    btn(side, "Project paths", home, ArrowLeft);
    btn(side, "Core lessons", back);
    el(side, "strong", name);
    el(side, "small", sub);
    items.forEach((item, j) =>
      btn(
        side,
        (done.includes(item.filename) ? "✓ " : j + 1 + "  ") + item.title,
        () => open(name, j),
        null,
        i === j ? "selected" : "",
      ),
    );
    const page = el(p, "article", null, "studio-page");
    const hero = el(page, "div", null, "studio-title " + (web ? "web" : ""));
    el(
      hero,
      "small",
      web
        ? "DAYS " + (i * 10 + 1) + "–" + (i * 10 + 10)
        : "DATA SCIENCE    /    WEEK " + (i + 1),
    );
    el(hero, "h1", l.title);
    el(hero, "p", l.why);
    el(page, "h2", web ? "Structure example" : "Worked example");
    el(page, "pre", l.example);
    if (web) {
      const body = el(page, "div", null, "studio-checks");
      l.days.forEach((text, j) => {
        const id = i * 10 + j + 1;
        const label = el(body, "label");
        const check = el(label, "input");
        check.type = "checkbox";
        check.checked = days.includes(id);
        check.onchange = () => {
          if (check.checked && !days.includes(id)) days.push(id);
          if (!check.checked && days.includes(id))
            days.splice(days.indexOf(id), 1);
          persist();
        };
        el(label, "strong", "Day " + id);
        el(label, "span", text);
      });
      el(
        page,
        "p",
        "Check off your own design review. The automated test checks the title, heading, required element nesting and absence of scripts. It cannot judge appearance or accessibility.",
      );
    } else {
      el(page, "h2", "Your task");
      el(page, "p", l.task);
      el(page, "pre", l.starter.split("\n")[0]);
      const hint = el(page, "details");
      el(hint, "summary", "Show hint");
      el(hint, "p", l.hint);
    }
    const actions = el(page, "div", null, "row");
    btn(
      actions,
      "Edit " + l.filename,
      () => edit(l.filename, l.starter),
      CodeXml,
      "primary",
    );
    const run = btn(
      actions,
      "Check in Linux",
      async () => {
        if (me.focused() && live.network)
          throw Error("Networked programs pause during focus");
        if (windows.get("Editor")?.panel.dirty)
          throw Error("Save your edits before testing");
        run.disabled = true;
        try {
          result.textContent = "Checking " + l.filename + "…";
          if (!Object.hasOwn(await save(), l.filename))
            throw Error("Open the starter and save it in Editor first.");
          const [code, text] = await request("test", l.test);
          if (code) {
            result.textContent = "Try again\n" + text;
            return;
          }
          if (!done.includes(l.filename)) done.push(l.filename);
        me.changed();
          persist();
          if (page.isConnected) open(name, i);
          notice("Passed · " + l.title);
        } catch (e) {
          result.textContent = e.message;
        } finally {
          run.disabled = false;
        }
      },
      Play,
    );
    btn(actions, "Take notes", () => tools.studySplit("Academy"), NotebookPen);
    const result = el(
      page,
      "output",
      done.includes(l.filename) ? "Passed · " + l.title : "",
    );
    result.role = "status";
    if (done.includes(l.filename) && !web) {
      const solved = el(page, "details");
      el(solved, "summary", "Review one solution");
      el(solved, "pre", l.solution);
    }
    const more = el(page, "div", null, "row");
    btn(
      more,
      web ? "HTTP foundations" : "Python foundations",
      () => go(web ? 71 : 81),
      GraduationCap,
    );
    if (i + 1 < items.length)
      btn(more, "Next project", () => open(name, i + 1), ArrowRight);
    else btn(more, "Project paths", home, Check);
  }
  if (topic) open(topic);
  else home();
}
