import { online, request, save } from "./machine.js";
import { destination } from "./browser.js";
import { appIcon } from "./art.js";
import { sandbox } from "./guide.js";
import { Plus } from "lucide";

const supported = /\.(py|sh|html)$/;
const reserved =
  "Launcher YouTube Google Wikipedia CodeCrafters Linux Chrome Web tasks user status sky toast dock-tip"
    .split(" ")
    .concat([
      "My day",
      "Linux apps",
      "File manager",
      "App store",
      "To-do list",
    ]);

function webAddress(input) {
  const { url } = destination(input);
  if (
    !url ||
    url.length > 2048 ||
    /^(?:localhost$|127\.|\[::1\]$)/.test(new URL(url).hostname)
  )
    throw Error("Use a public HTTPS website.");
  return url;
}

function validate({ name, file, url }, names) {
  if (
    typeof name !== "string" ||
    !/^[a-zA-Z][a-zA-Z0-9 _-]{0,31}$/.test(name) ||
    name !== name.trim()
  )
    throw Error(
      "Start with a letter. Use up to 32 letters, numbers, spaces, dashes or underscores.",
    );
  if (
    name in Object.prototype ||
    [...names, ...reserved].some((n) => n.toLowerCase() === name.toLowerCase())
  )
    throw Error("Choose a different app name.");
  if (file === undefined) {
    if (webAddress(url) !== url) throw Error("Choose an HTTPS URL.");
  } else if (
    typeof file !== "string" ||
    url !== undefined ||
    !supported.test(file) ||
    file.split("/").some((part) => !part || part === "." || part === "..")
  )
    throw Error("Choose a saved .py, .sh or .html file.");
}

// Validate names before using them for window IDs, activity keys or actions.
export function validApps(list = [], icons) {
  try {
    if (!Array.isArray(list) || list.length > 32) return false;
    const names = Object.keys(icons);
    for (const app of list) {
      validate(app, names);
      names.push(app.name);
    }
    return true;
  } catch {
    return false;
  }
}

export function installs(p, toolbar, desktop, tools, dock) {
  const { el, btn, state, persist, launch, windows, hide, icons } = tools;
  const section = el(desktop, "details", null, "my-apps");
  desktop.prepend(section);
  const heading = el(section, "summary");
  el(
    section,
    "p",
    "Pin a website to Launcher or turn a file saved in Linux into a desktop app. Removing a shortcut leaves your files intact.",
  );
  const form = el(section, "div", null, "row");
  const kind = el(form, "select");
  kind.setAttribute("aria-label", "App source");
  kind.add(new Option("Website", "site"));
  kind.add(new Option("Linux file", "file"));
  const source = el(form, "input");
  source.placeholder = "https://docs.python.org";
  source.setAttribute("aria-label", "App URL");
  const files = el(form, "select");
  files.setAttribute("aria-label", "Saved app file");
  const refresh = btn(form, "Refresh files", () => reload());
  const info = el(section, "small");
  const row = el(section, "div", null, "row");
  const name = el(row, "input");
  name.maxLength = 32;
  name.placeholder = "App name";
  name.setAttribute("aria-label", "App name");
  const error = el(section, "div");
  error.role = "status";
  const items = el(section, "div");
  const list = (state.myApps ??= []);
  function render() {
    heading.textContent = "My apps · " + list.length;
    items.replaceChildren();
    for (const app of list) {
      const line = el(items, "div", null, "row entry");
      line.append(appIcon(app.file ? app.name : "Browser"));
      const label = el(line, "div");
      el(label, "strong", app.name);
      el(label, "small", app.file || new URL(app.url).host);
      btn(line, "Open", () =>
        app.url ? tools.openSite(app.url) : launch(app.name),
      );
      btn(line, "Remove", () => {
        if (windows.has(app.name)) hide(windows.get(app.name), true);
        list.splice(list.indexOf(app), 1);
        persist();
        render();
        dock();
      });
    }
  }
  async function reload(selected) {
    const site = kind.value === "site";
    source.hidden = !site;
    files.hidden = refresh.hidden = site;
    error.textContent = "";
    info.textContent = site
      ? "Choose a public URL. Avoid private links or tokens. Website time counts under Browser."
      : "Use trusted Python or shell files, or a static HTML page. Scripts run only when you press Run in Linux.";
    if (site) return;
    files.replaceChildren(new Option("Reading home…", ""));
    try {
      const home = await save();
      files.replaceChildren(new Option("Choose a saved file", ""));
      for (const file of Object.keys(home)
        .filter((f) => supported.test(f))
        .sort())
        files.add(new Option(file, file));
      if (selected) files.value = selected;
      if (files.length === 1)
        error.textContent = "Save a .py, .sh or .html file in Editor first.";
    } catch (e) {
      files.replaceChildren(new Option("Waiting for Linux", ""));
      error.textContent = e.message + " Then refresh files.";
    }
  }
  kind.onchange = () => reload();
  btn(
    row,
    "Add to Launcher",
    () => {
      try {
        if (list.length >= 32)
          throw Error("Remove an app first. The limit is 32.");
        const app = { name: name.value.trim() };
        if (kind.value === "site") app.url = webAddress(source.value);
        else app.file = files.value;
        validate(app, [...Object.keys(icons), ...list.map((a) => a.name)]);
        list.push(app);
        try {
          persist();
        } catch (e) {
          list.pop();
          throw e;
        }
        source.value = name.value = "";
        render();
        dock();
        error.textContent = app.name + " added. Search for it in Launcher.";
      } catch (e) {
        error.textContent = e.message;
      }
    },
    null,
    "primary",
  );
  p.addApp = async (file) => {
    section.open = true;
    if (file) {
      kind.value = "file";
      name.value = file.split("/").pop().split(".")[0].slice(0, 32);
      await reload(file);
    }
    section.scrollIntoView({ block: "start" });
    (file ? name : kind).focus({ preventScroll: true });
  };
  btn(toolbar, "Add app", () => p.addApp(), Plus);
  reload();
  render();
}

export async function runApp(p, { name, file }, { el, btn, edit, windows }) {
  const row = el(p, "div", null, "row");
  el(row, "strong", file);
  const html = file.endsWith(".html");
  const output = el(p, "pre");
  btn(row, "View source", async () => {
    if (!Object.hasOwn(await save(), file))
      throw Error("File missing. Restore it or remove the shortcut in Store.");
    await edit(file);
  });
  if (html) {
    const frame = el(p, "iframe");
    frame.title = name;
    frame.style.cssText =
      "width:100%;height:calc(100% - 70px);background:white;border:0";
    const refresh = async () => {
      output.hidden = true;
      const home = await save();
      if (!Object.hasOwn(home, file))
        throw Error("Save " + file + " in Editor and refresh.");
      sandbox(
        frame,
        new TextDecoder().decode(
          Uint8Array.from(atob(home[file][0]), (c) => c.charCodeAt(0)),
        ),
      );
    };
    btn(row, "Refresh page", refresh);
    await refresh();
  } else {
    output.textContent =
      "Only run code you trust. This program runs in your Linux home and can modify your files. It has 20 seconds and no keyboard input.";
    const run = btn(
      row,
      "Run in Linux",
      async () => {
        if (
          windows.get("Editor")?.panel.dirty &&
          document.querySelector("#Editor input").value === file
        )
          throw Error("Save your changes in Editor first.");
        if (!online) throw Error("Wait for Linux to come online.");
        run.disabled = true;
        output.textContent = "Running…";
        try {
          const [code, text] = await request("run", file);
          output.textContent = text + "\nExit " + code;
          await save();
        } catch (e) {
          output.textContent = e.message;
        } finally {
          run.disabled = false;
        }
      },
      null,
      "primary",
    );
  }
}
