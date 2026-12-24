import {
  createElement,
  FilePlus2,
  FolderOpen,
  Play,
  Save,
  ListChecks,
  WrapText,
  Search,
  Replace,
  PackagePlus,
  ListOrdered,
  Upload,
  RefreshCcw,
  Download,
  Trash2,
  FolderInput,
  FileText,
  FileCode2,
  Image,
  FileChartColumn,
  LayoutGrid,
  List,
  FolderUp,
  ZoomIn,
  ZoomOut,
} from "lucide";
import "./workspace.css";

function illustrate(parent, shapes) {
  for (const b of parent.querySelectorAll("button")) {
    if (!Object.hasOwn(shapes, b.textContent) || b.querySelector("svg"))
      continue;
    b.prepend(createElement(shapes[b.textContent]));
  }
}

export function codeSurface(
  p,
  box,
  path,
  row,
  foot,
  { el, btn, launch, edit },
) {
  foot.classList.add("editor-actions");
  const surface = el(p, "div", null, "code-surface");
  box.before(surface);
  const numbers = el(surface, "pre");
  const mirror = el(surface, "pre");
  numbers.ariaHidden = mirror.ariaHidden = "true";
  surface.append(box);
  box.wrap = "off";
  box.style.whiteSpace = "pre";
  box.autocorrect = "off";
  const lang = el(row, "small", null, "language");
  const wrap = Array.from(foot.querySelectorAll("button")).find(
    (b) => b.textContent === "Wrap lines",
  );
  wrap.setAttribute("aria-pressed", "false");
  illustrate(row, { Save });
  illustrate(foot, {
    "Run saved file": Play,
    "Add as app": PackagePlus,
    Find: Search,
    "Replace all": Replace,
    "Go to line": ListOrdered,
    "Wrap lines": WrapText,
    "Lesson tests": ListChecks,
  });
  btn(row, "Files", () => launch("Files"), FolderOpen);
  btn(
    row,
    "New",
    () => {
      const name = prompt("File name", "example.py");
      if (name) return edit(name);
    },
    FilePlus2,
  );
  let zoom = 15;
  for (const [diff, icon] of [
    [1, ZoomIn],
    [-1, ZoomOut],
  ]) {
    const b = btn(
      foot,
      "",
      () => {
        zoom = Math.min(26, Math.max(11, zoom + diff));
        surface.style.setProperty("--zoom", zoom + "px");
        sync();
      },
      icon,
    );
    b.title = b.ariaLabel = diff > 0 ? "Larger code" : "Smaller code";
  }
  const tabs = el(p, "div", null, "code-tabs");
  row.after(tabs);
  const recent = new Set();
  p.remember = (name) => {
    recent.delete(name);
    recent.add(name);
    if (recent.size > 7) recent.delete(recent.values().next().value);
    tabs.replaceChildren();
    for (const key of [...recent].reverse()) {
      const b = btn(tabs, key.split("/").at(-1), () => edit(key), FileCode2);
      b.title = key;
      b.setAttribute("aria-current", String(key === name));
    }
  };
  const languages = {
    py: "Python",
    sh: "Shell",
    html: "HTML",
    css: "CSS",
    js: "JavaScript",
    md: "Markdown",
    json: "JSON",
    txt: "Text",
  };
  function sync() {
    numbers.scrollTop = mirror.scrollTop = box.scrollTop;
    mirror.scrollLeft = box.scrollLeft;
  }
  function paint() {
    const src = box.value;
    const ext = path.value.split(".").pop();
    lang.textContent = Object.hasOwn(languages, ext) ? languages[ext] : "Text";
    const plain =
      box.wrap !== "off" ||
      src.length > 80000 ||
      matchMedia("(forced-colors: active)").matches;
    surface.classList.toggle("plain-code", plain);
    if (plain) return;
    const count = src.split("\n").length;
    numbers.textContent = Array.from({ length: count }, (_, i) => i + 1).join(
      "\n",
    );
    const output = document.createDocumentFragment();
    let start = 0;
    const tokens =
      /(#[^\n]*|\/\/[^\n]*)|("(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*')|(\b(?:def|class|import|from|as|if|then|do|done|else|elif|for|in|lambda|not|is|raise|try|except|with|while|function|let|var|const|return|true|false|True|False|None|and|or|export|fi)\b)|(\b\d+(?:\.\d+)?\b)|(\b[a-zA-Z_]\w*(?=\()|<\/?[\w-]+)/g;
    for (const match of src.matchAll(tokens)) {
      output.append(src.slice(start, match.index));
      el(output, "span", match[0], "tok" + match.findIndex((x, i) => i && x));
      start = match.index + match[0].length;
    }
    output.append(src.slice(start) + "\n");
    mirror.replaceChildren(output);
    sync();
  }
  box.addEventListener("scroll", sync);
  box.addEventListener("input", paint);
  box.addEventListener("keydown", (e) => {
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
      e.preventDefault();
      e.stopPropagation();
      row.querySelector("button.primary").click();
    }
  });
  path.addEventListener("input", paint);
  wrap.addEventListener("click", paint);
  p.highlight = paint;
  paint();
}

export function fileView(row, list, filter, home, size, capacity, { el, btn }) {
  illustrate(row, {
    "New file": FilePlus2,
    Refresh: RefreshCcw,
    Import: Upload,
    "Import folder": FolderUp,
  });
  const space = el(list.parentNode, "progress", null, "file-space");
  space.max = capacity * 1048576;
  space.value = size;
  space.ariaLabel = "Synced home storage used";
  list.before(space);
  const options = el(list.parentNode, "div", null, "row file-options");
  list.before(options);
  list.className = "file-collection";
  const kind = (name) =>
    /\.(py|js|css|html|sh|java|ts|rs|c|cpp)$/i.test(name)
      ? "Code"
      : /\.(png|gif|jpe?g|webp)$/i.test(name)
        ? "Pictures"
        : /\.(csv|json|tsv|sqlite|db)$/i.test(name)
          ? "Data"
          : "Documents";
  const shapes = {
    Code: FileCode2,
    Pictures: Image,
    Data: FileChartColumn,
    Documents: FileText,
  };
  const empty = el(list.parentNode, "p", "No matching files.");
  let view = "All";
  const buttons = [];
  function apply() {
    let hits = 0;
    for (const r of list.children) {
      r.hidden =
        (view !== "All" && kind(r.dataset.path) !== view) ||
        !r.dataset.path.toLowerCase().includes(filter.value.toLowerCase());
      if (!r.hidden) hits++;
    }
    empty.hidden = hits > 0 || !list.children.length;
    for (const b of buttons)
      b.setAttribute("aria-pressed", String(view === b.textContent));
  }
  for (const [label, icon] of Object.entries({ All: FolderOpen, ...shapes }))
    buttons.push(
      btn(
        options,
        label,
        () => {
          view = label;
          apply();
        },
        icon,
      ),
    );
  const order = el(options, "select");
  order.ariaLabel = "Sort files";
  for (const name of ["Name", "Largest first"]) order.add(new Option(name));
  const sizes = new Map();
  for (const r of list.children) {
    const name = r.dataset.path;
    sizes.set(name, atob(home[name][0]).length);
    const k = kind(name);
    r.dataset.kind = k;
    illustrate(r, { Download, Delete: Trash2, Move: FolderInput });
    const file = r.querySelector("button");
    file.querySelector("svg").replaceWith(createElement(shapes[k]));
    if (k === "Pictures")
      file.onclick = () => {
        const d = el(document.body, "dialog", null, "tour image-view");
        btn(d, "Close", () => d.close());
        const img = el(d, "img");
        img.alt = name;
        img.src =
          "data:image/" +
          name.split(".").pop().toLowerCase().replace(/^jpg$/, "jpeg") +
          ";base64," +
          home[name][0];
        d.onclose = () => d.remove();
        d.showModal();
      };
  }
  order.onchange = () => {
    list.append(
      ...Array.from(list.children).sort((a, b) => {
        const x = a.dataset.path,
          y = b.dataset.path;
        return order.selectedIndex
          ? sizes.get(y) - sizes.get(x)
          : x.localeCompare(y);
      }),
    );
  };
  const layout = btn(
    options,
    "",
    () => {
      const grid = list.classList.toggle("tiles");
      layout.replaceChildren(createElement(grid ? List : LayoutGrid));
      layout.title = layout.ariaLabel = grid ? "List view" : "Grid view";
    },
    LayoutGrid,
  );
  layout.title = layout.ariaLabel = "Grid view";
  filter.oninput = apply;
  apply();
}
