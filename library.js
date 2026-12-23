import { contents } from "./guide.js";
import { marked } from "marked";
import DOMPurify from "dompurify";
import catalog from "./library.json";
import { request, save } from "./machine.js";
import {
  SquareTerminal,
  Layers,
  Globe,
  GitBranch,
  Database,
  Search,
  Network,
  Radio,
  Braces,
  Share2,
  Binary,
  Cpu,
  LayoutGrid,
} from "lucide";

const projects = {
  shell: [SquareTerminal, "Parse arguments and connect commands with pipes."],
  redis: [Layers, "Serve keys, expiry times and streams over TCP."],
  "http-server": [
    Globe,
    "Respond to requests, send files and handle compression.",
  ],
  git: [GitBranch, "Read objects, write trees and create commits."],
  sqlite: [Database, "Follow database pages to answer SQL queries."],
  grep: [Search, "Match patterns with a regular expression engine."],
  "dns-server": [Network, "Turn UDP packets into DNS questions and replies."],
  kafka: [Radio, "Read and write messages through a broker."],
  interpreter: [Braces, "Scan and execute programs written in Lox."],
  bittorrent: [Share2, "Decode metadata and exchange file pieces."],
  tokenizer: [Binary, "Learn byte pairs and turn text into token IDs."],
  "inference-engine": [Cpu, "Inspect tensors and generate text with GPT-2."],
};

export function library(
  p,
  { state, el, btn, persist, launch },
  edit,
  back,
  me,
) {
  const firstVisit = !Object.keys(state.library?.last || {}).length;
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
  function browse() {
    p.replaceChildren();
    const page = el(p, "article", null, "catalog");
    const row = el(page, "div", null, "row");
    el(row, "small", "ACADEMY   /   CODECRAFTERS");
    btn(row, "← 90-day path", back);
    el(page, "h1", "Build your own");
    el(
      page,
      "p",
      "Choose a project to open its Python starter. Run the first check in Linux and review later stages at your own pace.",
    );
    const grid = el(page, "div", null, "project-grid");
    for (const c of catalog) {
      const [icon, description] = projects[c.course];
      const count = c.stages.filter((s) =>
        progress.done.includes(c.course + "/" + s.id),
      ).length;
      const card = btn(
        grid,
        "",
        () => go(progress.last[c.course] || 0, c),
        icon,
      );
      card.dataset.course = c.course;
      el(card, "strong", c.title.replace(/^build your own /i, ""));
      el(card, "span", description);
      el(
        card,
        "small",
        count
          ? count + " / " + c.stages.length + " reviewed"
          : c.stages.length + " stages",
      );
    }
    el(
      page,
      "p",
      "Some later stages need a network connection, extra packages or external files. The tokenizer and inference projects are early access. Large models require separate storage.",
    );
  }
  if (firstVisit) return browse();
  p.replaceChildren();
  const side = contents(p, el, btn, "Project stages");
  btn(side, "← 90-day path", back);
  btn(side, "Browse all projects", browse, LayoutGrid, "primary");
  const select = el(side, "select");
  select.setAttribute("aria-label", "CodeCrafters course");
  for (const c of catalog)
    select.add(
      new Option(
        c.title.replace(/^build your own /i, "") + " (" + c.stages.length + ")",
        c.course,
      ),
    );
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
      ({
        grep: " -E a",
        git: " init",
        sqlite: " sample.db .dbinfo",
        interpreter: " tokenize empty.lox",
        bittorrent: " decode 5:orbit",
        tokenizer: " bytes text.txt",
        "inference-engine": " inspect model.safetensors",
      }[course.course] || ""),
  );
  if (index === 0) {
    const experiment = {
      interpreter:
        "Create a blank input with touch empty.lox. Check that the scanner emits EOF, two spaces and null.",
      bittorrent:
        "Decode 5:orbit as a JSON string. The number before the colon counts payload bytes. Try another five-byte word.",
      tokenizer:
        "Use printf 'café' > text.txt. Compare the length of your JSON array with wc -c text.txt. Which character needs two bytes?",
      "inference-engine":
        "The check creates a tiny tensor file in a temporary folder. Print a JSON list of names, types, shapes and the first four values. Full weights for later exercises need separate storage.",
      kafka:
        "Listen on localhost port 9092. Leave the program running and use another client to connect. The automatic check starts its own server, so stop yours with Ctrl+C first.",
      "dns-server":
        "Bind a UDP socket on 127.0.0.1 port 2053. Read a datagram and reply to its sender. Even a zero-byte reply is a valid datagram. Stop manual runs before testing.",
    }[course.course];
    if (experiment) el(card, "p", experiment);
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
    interpreter: `Path("empty.lox").touch()
assert run('tokenize','empty.lox',check=True).stdout.rstrip()==b'EOF  null', 'Expected EOF, two spaces and null'`,
    bittorrent: `assert json.loads(run("decode","6:planet",check=True).stdout)=="planet"`,
    tokenizer: `Path("text.txt").write_text("sun ☀")
assert json.loads(run("bytes","text.txt",check=True).stdout)==list("sun ☀".encode())`,
    "inference-engine": `import struct
header=json.dumps({"orbit":{"dtype":"I32","shape":[5],"data_offsets":[0,20]}}).encode()
header+=b" "*(-len(header)%8)
Path("tiny.safetensors").write_bytes(struct.pack("<Q",len(header))+header+struct.pack("<5i",2,3,5,7,11))
assert json.loads(run("inspect","tiny.safetensors",check=True).stdout)==[{"name":"orbit","shape":[5],"dtype":"I32","first":[2,3,5,7]}]`,
    "dns-server": `import socket
server=subprocess.Popen(["python3",path])
try:
    with socket.socket(socket.AF_INET,socket.SOCK_DGRAM) as s:
        s.settimeout(.25)
        for _ in range(35):
            s.sendto(b'orb',('127.0.0.1',2053))
            try:
                if s.recvfrom(512)[1][1]==2053: break
            except socket.timeout: pass
        else: raise AssertionError("No reply from UDP port 2053")
finally:
    server.kill()
    server.wait()`,
    shell: `assert run().stdout.startswith(b'$ '), 'Expected a dollar prompt and a space'`,
    git: `run('init',check=True)
assert Path('.git/objects').is_dir() and Path('.git/refs').is_dir()
assert Path('.git/HEAD').read_text().startswith('ref: refs/heads/')`,
    grep: `assert run('-E','a',input=b'apple').returncode==0
assert run('-E','a',input=b'dog').returncode==1`,
    sqlite: `Path('sample.db').write_bytes(b'SQLite format 3\\0'+bytes([16,0])+bytes(4078))
assert b'4096' in run('sample.db','.dbinfo').stdout`,
  };
  const port = { redis: 6379, kafka: 9092, "http-server": 4221 }[course];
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
import subprocess,os,tempfile,json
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
