import { marked } from "marked";
import DOMPurify from "dompurify";
import {
  NotebookPen,
  NotebookTabs,
  Download,
  Pin,
  PinOff,
  FilePlus2,
  ListChecks,
  Trash2,
  Bold,
  Italic,
  Heading2,
  List,
  Code,
  Eye,
  Quote,
  FileUp,
  BookOpen,
  CheckSquare,
  GraduationCap,
  ListTodo,
  Copy,
} from "lucide";
import "./notebook.css";

export function notebook(
  p,
  { el, btn, note, notes, persist, notice, me },
  index = 0,
  query = "",
) {
  p.replaceChildren();
  const layout = el(p, "div", null, "notebook");
  const side = el(layout, "section");
  const top = el(side, "div", null, "row");
  btn(top, "New note", () => note("Untitled", ""), FilePlus2, "primary");
  const picker = el(top, "input");
  picker.type = "file";
  picker.hidden = true;
  picker.accept = ".md,.txt,.markdown";
  picker.ariaLabel = "Import study note";
  btn(top, "Import", () => picker.click(), FileUp);
  picker.onchange = async () => {
    const file = picker.files?.[0];
    if (!file) return;
    picker.value = "";
    try {
      if (!/\.(md|markdown|txt)$/i.test(file.name) || file.size > 524288)
        throw Error("Choose a Markdown or text file up to 512 KiB.");
      note(file.name.replace(/\.[^.]+$/, ""), await file.text());
    } catch (e) {
      notice(e.message);
    }
  };
  const q = el(side, "input");
  q.placeholder = "Find a note";
  q.ariaLabel = q.placeholder;
  q.type = "search";
  q.value = query;
  const list = el(side, "div", null, "paper-list");
  const redraw = (i) =>
    notebook(p, { el, btn, note, notes, persist, notice, me }, i, q.value);
  const show = () => {
    list.replaceChildren();
    const hits = notes
      .map((n, i) => ({ n, i }))
      .filter(({ n }) =>
        (n.title + " " + n.text).toLowerCase().includes(q.value.toLowerCase()),
      )
      .sort((a, b) => Number(!!b.n.pin) - Number(!!a.n.pin));
    for (const { n, i } of hits) {
      const pick = btn(list, "", () => redraw(i), n.pin ? Pin : NotebookPen);
      pick.setAttribute("aria-current", String(i === index));
      const info = el(pick, "div");
      el(info, "strong", n.title || "Untitled");
      el(info, "small", n.text.trim().slice(0, 75) || "Empty note");
    }
    if (!hits.length && notes.length) el(list, "p", "No matching notes");
  };
  q.oninput = show;
  show();
  const paper = el(layout, "div", null, "paper");
  const n = notes[index];
  const templates = [
    [
      "Lecture",
      BookOpen,
      "Topic and date\n\n## Main idea\n\n## Evidence and examples\n\n## Summary in three sentences\n",
    ],
    [
      "Recall",
      GraduationCap,
      "## Question\n\n## My answer from memory\n\n## Check against the source\n\n## Try again on\n",
    ],
    [
      "Project",
      ListTodo,
      "## Goal\n\n- [ ] Define the smallest working example\n- [ ] Test a failure\n- [ ] Explain what changed\n\n## What I learned\n",
    ],
  ];
  const templateBar = el(paper, "div", null, "templates");
  el(templateBar, "small", "Start with a template");
  for (const [label, icon, text] of templates)
    btn(templateBar, label, () => note(label, text), icon);
  if (!n) {
    el(paper, "h1", "Your study notebook");
    el(
      paper,
      "p",
      "Capture a question, a code snippet or a video timestamp. Open Browser or Academy beside your notes to keep the source in view.",
    );
    btn(
      paper,
      "Write a study reflection",
      () =>
        note(
          "Study reflection",
          "## What I learned\n\n## What surprised me\n\n## Try next\n",
        ),
      NotebookTabs,
    );
    paper.append(templateBar);
    return;
  }
  const choices = el(paper, "details", null, "template-picker");
  el(choices, "summary", "New from template");
  choices.append(templateBar);
  const title = el(paper, "input");
  title.value = n.title;
  title.ariaLabel = "Note title";
  title.placeholder = "Untitled";
  const tools = el(paper, "div", null, "row");
  const box = el(paper, "textarea");
  box.value = n.text;
  box.placeholder = "Write your thoughts…";
  const preview = el(paper, "div", null, "note-preview");
  preview.hidden = true;
  const footer = el(paper, "div", null, "row");
  const stats = el(footer, "small");
  const count = () =>
    (stats.textContent =
      (box.value.match(/\S+/g) || []).length + " words · saved locally");
  count();
  const update = () => {
    n.title = title.value;
    n.text = box.value;
    try {
      persist();
      count();
    } catch {
      stats.textContent = "Storage full. Download this note now.";
    }
    show();
  };
  title.oninput = box.oninput = update;
  const edits = [];
  for (const [label, icon, prefix, suffix = ""] of [
    ["Heading", Heading2, "## "],
    ["Bold", Bold, "**", "**"],
    ["Italic", Italic, "_", "_"],
    ["List", List, "- "],
    ["Checklist", CheckSquare, "- [ ] "],
    ["Quote", Quote, "> "],
    ["Inline code", Code, "`", "`"],
  ]) {
    const b = btn(
      tools,
      "",
      () => {
        const { selectionStart: a, selectionEnd: z } = box;
        const start = suffix || !a ? a : box.value.lastIndexOf("\n", a - 1) + 1;
        box.setRangeText(prefix + box.value.slice(start, z) + suffix, start, z);
        box.focus();
        box.setSelectionRange(a + prefix.length, z + prefix.length);
        update();
      },
      icon,
    );
    b.title = b.ariaLabel = label;
    edits.push(b);
  }
  const flip = btn(
    tools,
    "Preview",
    () => {
      if (preview.hidden) {
        // Keep line numbers outside the HTML sanitizer. Render checkboxes
        // only for actual Markdown tasks that matched the parsed output.
        const tasks = [];
        let fenced = false;
        for (const [i, line] of box.value.split("\n").entries()) {
          if (/^\s*(```|~~~)/.test(line)) fenced = !fenced;
          if (!fenced && /^ {0,3}[-*+] \[[ xX]\] /.test(line)) tasks.push(i);
        }
        preview.innerHTML = DOMPurify.sanitize(marked.parse(box.value), {
          ALLOWED_TAGS: [
            "p",
            "strong",
            "em",
            "br",
            "pre",
            "code",
            "del",
            "h1",
            "h2",
            "h3",
            "h4",
            "h5",
            "h6",
            "ul",
            "ol",
            "li",
            "hr",
            "blockquote",
            "table",
            "thead",
            "tbody",
            "tr",
            "th",
            "td",
          ],
          ALLOWED_ATTR: [],
          ADD_TAGS: ["input"],
          ADD_ATTR: ["type", "checked", "disabled"],
        });
        const inputs = [...preview.querySelectorAll("input")];
        const mapped =
          inputs.length === tasks.length &&
          inputs.every((input) => input.type === "checkbox" && input.disabled);
        for (const [i, input] of inputs.entries()) {
          if (!mapped) {
            input.remove();
            continue;
          }
          const lines = box.value.split("\n");
          input.checked = /\[[xX]\]/.test(lines[tasks[i]].split("] ")[0] + "]");
          input.disabled = false;
          input.ariaLabel = "Complete task " + (i + 1);
          input.onchange = () => {
            const current = box.value.split("\n");
            current[tasks[i]] = current[tasks[i]].replace(
              /\[[ xX]\]/,
              input.checked ? "[x]" : "[ ]",
            );
            box.value = current.join("\n");
            update();
          };
        }
      }
      preview.hidden = !preview.hidden;
      box.hidden = !preview.hidden;
      for (const b of edits) b.disabled = box.hidden;
      flip.lastChild.textContent = box.hidden ? "Write" : "Preview";
    },
    Eye,
  );
  btn(
    footer,
    n.pin ? "Unpin" : "Pin",
    () => {
      n.pin = !n.pin;
      persist();
      redraw(index);
    },
    n.pin ? PinOff : Pin,
  );
  btn(
    footer,
    "Make task",
    () => {
      me.addTask(n.title);
      notice("Added to My day");
    },
    ListChecks,
  );
  btn(
    footer,
    "Duplicate",
    () => note((n.title || "Untitled") + " · copy", box.value),
    Copy,
  );
  btn(
    footer,
    "Download",
    () => {
      const a = document.createElement("a");
      a.download =
        (n.title || "Orbit").replace(/[^\w. -]/g, "_").slice(0, 90) + ".md";
      a.href = URL.createObjectURL(
        new Blob([box.value], { type: "text/markdown;charset=utf-8" }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    },
    Download,
  );
  btn(
    footer,
    "Delete note",
    () => {
      if (confirm("Delete this note?")) {
        notes.splice(index, 1);
        persist();
        redraw(0);
      }
    },
    Trash2,
  );
}
