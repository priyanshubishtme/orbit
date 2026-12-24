import DOMPurify from "dompurify";
import {
  Bold,
  Italic,
  Underline,
  Heading1,
  Heading2,
  Pilcrow,
  Quote,
  List,
  ListOrdered,
  Undo2,
  Redo2,
  FilePlus2,
  Download,
  Trash2,
  FileText,
} from "lucide";
import "./documents.css";

// The saved format has no remote resources, style attributes, links or active elements.
const sanitize = (html) =>
  DOMPurify.sanitize(html, {
    ALLOWED_TAGS: [
      "h1",
      "h2",
      "p",
      "div",
      "br",
      "blockquote",
      "ul",
      "ol",
      "li",
      "strong",
      "em",
      "b",
      "i",
      "u",
      "span",
    ],
    ALLOWED_ATTR: [],
    ALLOW_DATA_ATTR: false,
    ALLOW_ARIA_ATTR: false,
  });
const sheetCSS = `body{max-width:46rem;margin:3rem auto;padding:0 2rem;font:18px/1.7 Georgia,serif;overflow-wrap:anywhere;color:#192440}
h1,h2{line-height:1.25}blockquote{border-left:3px solid #ec9061;margin:1em 0;padding-left:1em}`;
export default function Documents(p, { el, btn, store, initial }) {
  const docs =
    Array.isArray(initial) && initial.length
      ? initial
      : [{ title: "Untitled", body: "" }];
  let current = 0;
  const area = el(p, "div", null, "writing");
  const header = el(area, "div", null, "row");
  const titles = el(header, "select");
  titles.ariaLabel = "Saved documents";
  const name = el(header, "input");
  name.ariaLabel = "Document title";
  name.maxLength = 128;
  const tools = el(area, "div", null, "row format-bar");
  const scroll = el(area, "div", null, "writing-desk");
  let sheet;
  const foot = el(area, "div", null, "row");
  const info = el(foot, "small");
  function save() {
    const doc = docs[current];
    doc.title = name.value;
    doc.body = sanitize(sheet.innerHTML);
    titles.options[current].textContent = doc.title || "Untitled";
    try {
      store(docs);
      info.textContent =
        (sheet.innerText.match(/\S+/g) || []).length + " words · saved locally";
      return true;
    } catch {
      info.textContent =
        "Local storage is full. Export your work before closing.";
      return false;
    }
  }
  function open(i) {
    current = i;
    // Replace the editing host when switching documents to isolate undo history.
    scroll.replaceChildren();
    sheet = el(scroll, "div", null, "sheet");
    sheet.contentEditable = "true";
    sheet.role = "textbox";
    sheet.ariaLabel = "Document text";
    sheet.ariaMultiLine = "true";
    sheet.spellcheck = true;
    name.oninput = sheet.oninput = save;
    sheet.onpaste = (e) => {
      e.preventDefault();
      document.execCommand(
        "insertText",
        false,
        e.clipboardData.getData("text/plain"),
      );
    };
    sheet.ondrop = (event) => event.preventDefault();
    sheet.onbeforeinput = (e) => {
      if (
        ["insertFromDrop", "insertFromPasteAsQuotation", "insertLink"].includes(
          e.inputType,
        )
      )
        e.preventDefault();
    };
    titles.replaceChildren();
    docs.forEach((d, j) => titles.add(new Option(d.title || "Untitled", j)));
    titles.value = i;
    name.value = docs[i].title;
    sheet.innerHTML = sanitize(docs[i].body);
    scroll.scrollTop = 0;
    save();
  }
  titles.onchange = () => open(+titles.value);
  for (const [label, icon, command, value] of [
    ["Undo", Undo2, "undo"],
    ["Redo", Redo2, "redo"],
    ["Title", Heading1, "formatBlock", "h1"],
    ["Heading", Heading2, "formatBlock", "h2"],
    ["Paragraph", Pilcrow, "formatBlock", "p"],
    ["Bold", Bold, "bold"],
    ["Italic", Italic, "italic"],
    ["Underline", Underline, "underline"],
    ["Quote", Quote, "formatBlock", "blockquote"],
    ["Bullets", List, "insertUnorderedList"],
    ["Numbering", ListOrdered, "insertOrderedList"],
  ]) {
    const b = btn(
      tools,
      "",
      () => {
        sheet.focus();
        document.execCommand(command, false, value);
        save();
      },
      icon,
    );
    b.title = b.ariaLabel = label;
    b.onmousedown = (e) => e.preventDefault();
  }
  function create(title, body) {
    if (!save()) return;
    docs.unshift({ title, body });
    open(0);
    name.select();
  }
  btn(header, "New", () => create("Untitled", ""), FilePlus2);
  btn(
    foot,
    "Lab report",
    () =>
      create(
        "Lab report",
        "<h1>Lab report</h1><h2>Question</h2><p>What do you expect to happen?</p><h2>Method</h2><p>Describe the data and the experiment.</p><h2>Results</h2><p>Record one measurement and one surprise.</p><h2>Limitations</h2><p>What would change your conclusion?</p>",
      ),
    FileText,
  );
  btn(
    foot,
    "Export HTML",
    () => {
      const temp = document.createElement("span");
      temp.textContent = name.value;
      const html =
        '<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' +
        temp.innerHTML +
        "</title><style>" +
        sheetCSS +
        "</style><body>" +
        sanitize(sheet.innerHTML) +
        "</body></html>";
      const a = document.createElement("a");
      a.download =
        (name.value || "Untitled").replace(/[^\w. -]/g, "_") + ".html";
      a.href = URL.createObjectURL(
        new Blob([html], { type: "text/html;charset=utf-8" }),
      );
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
    },
    Download,
  );
  btn(
    foot,
    "Delete",
    () => {
      if (!confirm("Delete this document?")) return;
      docs.splice(current, 1);
      if (!docs.length) docs.push({ title: "Untitled", body: "" });
      open(0);
    },
    Trash2,
  );
  open(0);
}
