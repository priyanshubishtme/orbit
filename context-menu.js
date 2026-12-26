import {
  createElement,
  FolderOpen,
  Settings,
  Sparkles,
  Search,
  Minus,
  Maximize2,
  X,
  Download,
  Pencil,
  Trash2,
  Copy,
  LayoutGrid,
} from "lucide";
import "./context-menu.css";

// Menus invoke the same application actions as the visible controls.
export function contextMenu({ launch, windows, hide }) {
  const menu = document.createElement("div");
  menu.className = "orbit-context";
  menu.hidden = true;
  menu.setAttribute("role", "menu");
  menu.setAttribute("aria-label", "Actions");
  document.body.append(menu);
  function close(restore = false) {
    menu.hidden = true;
    if (restore) menu.returnFocus?.focus();
  }
  function show(event) {
    const target = event.target;
    const file = target.closest("#Files .file-collection .entry");
    const dock = target.closest("nav button[data-name]");
    const shortcut = target.closest(".shortcuts button[data-app]");
    const bar = target.closest(".window .bar");
    const background = target.closest(".desktop");
    if (
      !file &&
      !dock &&
      !shortcut &&
      !bar &&
      !(background && target === background)
    )
      return;
    let items = [],
      title = "Desktop";
    const add = (label, icon, fn) => items.push([label, icon, fn]);
    if (file) {
      title = file.dataset.path;
      for (const [label, icon] of [
        ["Open", FolderOpen],
        ["Download", Download],
        ["Archive", Copy],
        ["Move", Pencil],
        ["Delete", Trash2],
      ]) {
        const action =
          label === "Open"
            ? file.querySelector("button")
            : [...file.querySelectorAll("button")].find(
                (button) => button.textContent.trim() === label,
              );
        if (action) add(label, icon, () => action.click());
      }
    } else if (dock || shortcut) {
      const name = dock?.dataset.name || shortcut.dataset.app;
      title = name === "Display" ? "Linux apps" : name;
      if (name === "Launcher")
        add("Search apps and lessons", Search, () =>
          document.querySelector("nav button[data-name=Launcher]").click(),
        );
      else {
        add("Open " + title, FolderOpen, () => launch(name));
        const window = windows.get(name);
        if (window && !window.hidden)
          add("Minimize", Minus, () => hide(window));
        if (window && !window.hidden && !["Terminal", "Editor"].includes(name))
          add("Close", X, () => hide(window, true));
      }
    } else if (bar) {
      const window = bar.closest(".window");
      title = window.id;
      for (const [label, icon] of [
        ["Minimize", Minus],
        ["Maximize or restore", Maximize2],
        ["Close", X],
      ]) {
        const action = bar.querySelector('button[title="' + label + '"]');
        if (action) add(label, icon, () => action.click());
      }
    } else {
      add("Search apps and lessons", Search, () =>
        document.querySelector("nav button[data-name=Launcher]").click(),
      );
      add("My day", LayoutGrid, () => launch("Me"));
      add("Personalization", Settings, () => launch("Settings"));
      if (window.orbitDesktop)
        add("Talk to Nora", Sparkles, () => launch("Assistant"));
    }
    if (!items.length) return;
    event.preventDefault();
    menu.returnFocus = target.closest("button") || document.activeElement;
    menu.replaceChildren();
    const heading = document.createElement("strong");
    heading.textContent = title;
    menu.append(heading);
    for (const [label, icon, fn] of items) {
      const button = document.createElement("button");
      button.type = "button";
      button.setAttribute("role", "menuitem");
      button.append(createElement(icon), document.createTextNode(label));
      button.onclick = () => {
        close();
        fn();
      };
      menu.append(button);
    }
    menu.hidden = false;
    const rect = target.getBoundingClientRect();
    const x = event.clientX || rect.left;
    const y = event.clientY || rect.bottom;
    menu.style.left =
      Math.max(4, Math.min(x, innerWidth - menu.offsetWidth - 4)) + "px";
    menu.style.top =
      Math.max(4, Math.min(y, innerHeight - menu.offsetHeight - 4)) + "px";
    menu.querySelector("button").focus();
  }
  document.addEventListener("contextmenu", show);
  document.addEventListener("pointerdown", (event) => {
    if (!menu.contains(event.target)) close();
  });
  document.addEventListener("keydown", (event) => {
    if (menu.hidden) return;
    if (event.key === "Escape") {
      event.preventDefault();
      close(true);
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      const buttons = [...menu.querySelectorAll("button")];
      const index = buttons.indexOf(document.activeElement);
      buttons[
        (index + (event.key === "ArrowDown" ? 1 : -1) + buttons.length) %
          buttons.length
      ].focus();
    }
  });
  window.addEventListener("resize", () => close());
}
