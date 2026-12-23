import { marked } from "marked";
import DOMPurify from "dompurify";
import catalog from "./library.json";
import { request, save } from "./machine.js";

export function library(
  p,
  { state, el, btn, persist, launch },
  edit,
  back,
  me,
) {
  const progress = (state.library ??= { done: [], course: "shell", last: {} });
  const course =
    catalog.find((c) => c.course === progress.course) || catalog[0];
  const index = progress.last[course.course] || 0;
  const stage = course.stages[index] || course.stages[0];
  const id = course.course + "/" + stage.id;
  const root = "projects/" + course.course;
  function go(n, c = course) {
    progress.course = c.course;
    progress.last[c.course] = n;
    persist();
    library(p, { state, el, btn, persist, launch }, edit, back, me);
  }
  p.replaceChildren();
  const side = el(p, "div", null, "side");
  btn(side, "← 90-day path", back);
  el(side, "strong", "CodeCrafters");
  const select = el(side, "select");
  select.setAttribute("aria-label", "CodeCrafters course");
  for (const c of catalog)
    select.add(new Option(c.title + " (" + c.stages.length + ")", c.course));
  select.value = course.course;
  select.onchange = () =>
    go(
      progress.last[select.value] || 0,
      catalog.find((c) => c.course === select.value),
    );
  const q = el(side, "input");
  q.placeholder = "Search stages";
  q.setAttribute("aria-label", q.placeholder);
  const list = el(side, "div");
  function filter() {
    list.replaceChildren();
    let group;
    course.stages.forEach((s, i) => {
      if (
        ![s.group, s.title, s.id]
          .join(" ")
          .toLowerCase()
          .includes(q.value.toLowerCase())
      )
        return;
      if (group !== s.group) el(list, "small", (group = s.group));
      btn(
        list,
        (progress.done.includes(course.course + "/" + s.id) ? "✓ " : "") +
          (i + 1) +
          "  " +
          s.title,
        () => go(i),
        null,
        i === index ? "selected" : "",
      );
    });
    if (!list.children.length) el(list, "p", "No matching stages");
  }
  q.oninput = filter;
  filter();
  list.querySelector(".selected")?.scrollIntoView({ block: "nearest" });
  const page = el(p, "article", null, "cc");
  const top = el(page, "div", null, "row");
  el(
    top,
    "small",
    course.title + "  /  " + (index + 1) + " of " + course.stages.length,
  );
  if (index) btn(top, "Previous", () => go(index - 1));
  if (index + 1 < course.stages.length) btn(top, "Next", () => go(index + 1));
  el(page, "h1", stage.title);
  const card = el(page, "section", null, "project");
  el(
    card,
    "small",
    stage.group + " · " + stage.difficulty.replaceAll("_", " "),
  );
  const actions = el(card, "div", null, "row");
  btn(
    actions,
    "Edit Python starter",
    () => edit(root + "/main.py", course.starter),
    null,
    "primary",
  );
  btn(actions, "Terminal", () => launch("Terminal"));
  btn(
    actions,
    progress.done.includes(id) ? "Reviewed ✓" : "Mark reviewed",
    () => {
      progress.done = progress.done.includes(id)
        ? progress.done.filter((k) => k !== id)
        : [...progress.done, id];
      go(index);
    },
  );
  el(
    card,
    "p",
    "Save in Editor, then try this command in Terminal. Examples use your Orbit Python path. Mark stages reviewed as you work. CodeCrafters grading stays separate.",
  );
  el(
    card,
    "pre",
    "python3 " +
      root +
      "/main.py" +
      ({ grep: " -E a", git: " init", sqlite: " sample.db .dbinfo" }[
        course.course
      ] || ""),
  );
  if (index === 0) {
    const out = el(card, "output");
    btn(actions, "Check first stage", async () => {
      if (!me.allowed("Terminal")) throw Error("Linux programs are paused");
      if (!Object.hasOwn(await save(), root + "/main.py"))
        throw Error("Save the starter first");
      out.textContent = "Testing in Linux…";
      let result;
      try {
        result = await request("test", firstCheck(course.course));
      } catch (e) {
        out.textContent = e.message;
        return;
      }
      const [code, msg] = result;
      out.textContent = code
        ? "Check the saved program.\n" + msg
        : "First stage passed locally";
    });
  }
  function md(parent, source) {
    const area = el(parent, "div");
    area.innerHTML = DOMPurify.sanitize(marked.parse(source), {
      ALLOWED_TAGS: [
        "p",
        "h1",
        "h2",
        "h3",
        "h4",
        "code",
        "pre",
        "blockquote",
        "ul",
        "ol",
        "li",
        "table",
        "th",
        "td",
        "tr",
        "thead",
        "tbody",
        "em",
        "strong",
        "a",
        "br",
        "hr",
      ],
      ALLOWED_ATTR: ["href"],
    });
    for (const a of area.querySelectorAll("a")) {
      const href = a.getAttribute("href");
      a.removeAttribute("href");
      if (href?.startsWith("https://")) {
        a.setAttribute("role", "link");
        a.tabIndex = 0;
        a.onclick = () => me.open(href);
        a.onkeydown = (e) => {
          if (e.key === "Enter") a.click();
        };
      }
    }
  }
  const overview = el(page, "details");
  el(overview, "summary", "Project overview");
  md(overview, course.summary);
  md(page, stage.body);
  btn(page, "Original stage ↗", () =>
    me.open(
      course.source +
        "/blob/" +
        course.commit +
        "/stage_descriptions/" +
        stage.file,
    ),
  );
  const license = el(page, "details");
  el(license, "summary", "CodeCrafters · MIT license and attribution");
  el(license, "pre", course.license);
}
export function firstCheck(course) {
  const checks = {
    shell: `assert run().stdout.startswith(b'$ '), 'Expected a dollar prompt and a space'`,
    git: `run('init',check=True)
assert Path('.git/objects').is_dir() and Path('.git/refs').is_dir()
assert Path('.git/HEAD').read_text().startswith('ref: refs/heads/')`,
    grep: `assert run('-E','a',input=b'apple').returncode==0
assert run('-E','a',input=b'dog').returncode==1`,
    sqlite: `Path('sample.db').write_bytes(b'SQLite format 3\\0'+bytes([16,0])+bytes(4078))
assert b'4096' in run('sample.db','.dbinfo').stdout`,
  };
  const port = course === "redis" ? 6379 : 4221;
  const network =
    `import socket,time
server=subprocess.Popen(['python3',path])
try:
    for i in range(50):
        try:
            with socket.create_connection(('127.0.0.1',` +
    port +
    `),timeout=.3): break
        except OSError: time.sleep(.1)
    else: raise AssertionError('Cannot connect on port ` +
    port +
    `')
finally:
    server.terminate()
    server.wait()`;
  return (
    `python3 - <<'PY'
from pathlib import Path
import subprocess,os,tempfile
path=Path("projects/` +
    course +
    `/main.py").absolute()
tmp=tempfile.TemporaryDirectory()
os.chdir(tmp.name)
def run(*args,**opts):
    return subprocess.run(['python3',path,*args],capture_output=True,timeout=12,**opts)
` +
    (checks[course] || network) +
    "\nPY"
  );
}
