const maps = [
  [
    "Trace the output",
    ["Command", "Arguments", "Standard output"],
    "Try an empty input. Check whether a blank line and no output look the same in your terminal. Pipe into wc -c to count the difference.",
  ],
  [
    "Ask the kernel",
    ["Process", "System call", "Kernel"],
    "Compare uname -m with uname -r. The first describes the machine architecture. The second identifies the kernel release. Only one is relevant to choosing a binary.",
  ],
  [
    "Follow a process",
    ["Parent", "Child PID", "Exit status"],
    "Start sleep 10 in the background using &. Find its PID with echo $! and use wait to collect its result. The shell stays alive after its child exits.",
  ],
  [
    "Read a memory budget",
    ["Address space", "Resident pages", "Physical RAM"],
    "Open /proc/meminfo twice. Compare MemFree and MemAvailable. Linux can reclaim some cached pages before refusing new allocations.",
  ],
  [
    "Resolve a path",
    ["Directory", "Name", "Inode"],
    "Write a small file in /tmp. Make a hard link and compare both inode numbers with ls -i. Removing either name leaves the other readable.",
  ],
  [
    "Follow the bytes",
    ["Sender", "TCP stream", "Receiver"],
    "Think of two writes containing he and llo. A receiver could read hel followed by lo. Decide how to recognize a complete message before parsing it.",
  ],
  [
    "Build an interactive shell",
    ["Scan", "Expand", "Execute"],
    "Trace echo 'a|b' | cat by hand. The scanner should see one separator. Split first and strip the quotes later. Close unused pipe ends or the final reader may wait forever.",
  ],
  [
    "Build a key server",
    ["RESP bytes", "Command", "Key space", "Reply"],
    "Compare a missing key with a stored empty string. A null reply starts with $-1. An empty value starts with $0 and still has a second line ending.",
  ],
  [
    "Call a remote method",
    ["Envelope", "Decode", "Dispatch", "Encode"],
    "Try receiving a header in two parts. A partial header means wait. A complete header with an unsupported flag means reject. EOF in the middle means the sender left.",
  ],
  [
    "Build a text editor",
    ["Keystroke", "Buffer", "Cursor", "Render"],
    "Place the cursor at the start of cat and press backspace. A negative slice could silently erase the last letter. Test cursor zero and the end after every operation.",
  ],
  [
    "Serve your first page",
    ["GET", "Route", "HTML", "Response"],
    "Try the query ?name=A%26B. Decode the query before escaping HTML. Compare the response length in bytes with the number of visible letters.",
  ],
  [
    "Ship a log analyzer",
    ["Read", "Validate", "Count", "Report"],
    "Feed the same records in a different order. Counts should stay identical. A second sort key makes the output stable when two labels have the same count.",
  ],
];
export function guide(page, l, lessons, state, el, btn, go) {
  const group = lessons.filter((a) => a.course === l.course);
  const [title, flow, experiment] =
    maps[[...new Set(lessons.map((a) => a.course))].indexOf(l.course)];
  const card = el(page, "section", null, "project");
  const meta = el(card, "div", null, "row");
  el(meta, "strong", title);
  el(meta, "small", "Stage " + (group.indexOf(l) + 1) + " of " + group.length);
  const steps = el(card, "div", null, "steps");
  for (const day of group) {
    const b = btn(
      steps,
      String(day.day),
      () => go(day.day),
      null,
      state.completed.includes(day.day) ? "done" : "",
    );
    b.title = day.title;
    b.setAttribute("aria-label", "Day " + day.day + " " + day.title);
    if (day === l) b.setAttribute("aria-current", "step");
  }
  const lab = el(card, "details");
  el(lab, "summary", flow.join("  →  "));
  el(lab, "p", experiment);
  const attempts = state.attempts?.[l.day];
  if (attempts)
    el(
      card,
      "small",
      attempts +
        " test run" +
        (attempts === 1 ? "" : "s") +
        " · " +
        (state.completed.includes(l.day) ? "Completed" : "In progress"),
    );
}
export function preview(p, box, el, btn) {
  const wrap = el(p, "details", null, "preview");
  el(wrap, "summary", "Live HTML preview");
  const tools = el(wrap, "div", null, "row");
  const width = el(tools, "select");
  width.setAttribute("aria-label", "Preview width");
  for (const [label, size] of [
    ["Fit window", "100%"],
    ["Phone", "375px"],
    ["Tablet", "768px"],
    ["Laptop", "1280px"],
  ])
    width.add(new Option(label, size));
  width.onchange = () => (frame.style.width = width.value);
  btn(tools, "Starter page", () => {
    if (
      box.value &&
      !confirm("Replace the editor contents with a sample page?")
    )
      return;
    box.value = `<!doctype html>
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Field notes</title>
<style>
body { margin: 8%; font: 18px system-ui; color: #193c44; background: #eef6f2 }
article { padding: 2rem; background: white; border-radius: 24px }
h1 { font: 3rem Georgia; margin: .4em 0 }
@media(max-width: 480px) { h1 { font-size: 2rem } }
</style>
<article>
  <small>ORBIT / 01</small>
  <h1>Field notes</h1>
  <p>Write about something you learned today.</p>
</article>`;
    box.dispatchEvent(new Event("input"));
  });
  el(tools, "small", "HTML + CSS · scripts and external assets blocked");
  const frame = el(wrap, "iframe");
  frame.title = "Sandboxed HTML preview";
  frame.setAttribute("sandbox", "");
  frame.referrerPolicy = "no-referrer";
  let timer;
  function render() {
    if (!wrap.open) return;
    sandbox(frame, box.value);
  }
  wrap.ontoggle = render;
  box.addEventListener("input", () => {
    clearTimeout(timer);
    timer = setTimeout(render, 180);
  });
}

// Readers on small screens can swap the lesson for its table of contents.
export function contents(p, el, btn, label) {
  const toggle = btn(
    p,
    label,
    () => {
      const expanded = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!expanded));
      toggle.textContent = expanded ? label : "← Return to lesson";
    },
    null,
    "outline-toggle",
  );
  toggle.setAttribute("aria-expanded", "false");
  return el(p, "div", null, "side");
}

export function sandbox(frame, source) {
  frame.setAttribute("sandbox", "");
  frame.referrerPolicy = "no-referrer";
  frame.srcdoc =
    '<meta http-equiv="Content-Security-Policy" content="default-src &apos;none&apos;; style-src &apos;unsafe-inline&apos;; img-src data:; base-uri &apos;none&apos;; form-action &apos;none&apos;">' +
    source;
}
