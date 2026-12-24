import { phoneStore } from "./android.js";
import { installs } from "./my-apps.js";
import { appIcon } from "./art.js";
import { LayoutGrid, Monitor, Check, ExternalLink } from "lucide";

const catalog = [
  ["Board", "Plan today with Me and the assistant"],
  ["Flashcards", "Build a deck with spaced reviews"],
  ["Documents", "Write, format and export a report"],
  ["DataLab", "Explore CSVs with statistics and charts"],
  ["Focus", "Time a study sprint or take a break"],
  ["Soundscape", "Mix rain, breeze and a soft drone"],
  ["Sketch", "Draw by hand and save a PNG"],
  ["Calculator", "Arithmetic and percentages"],
  ["Keys", "Type code or song lines with music"],
];

export function store(p, tools, { me, linux, packs, dock }) {
  const { el, btn, state, windows, launch, hide, persist, hostServer } = tools;
  const heading = el(p, "div", null, "shop-heading row");
  heading.append(appIcon("Store"));
  const title = el(heading, "div");
  el(title, "small", "ORBIT");
  el(title, "h1", "App Store");

  const toolbar = el(p, "div", null, "shop-toolbar row");
  const desktop = el(p, "section", null, "shop-desktop");
  const grid = el(desktop, "div", null, "shop-grid");
  const guest = el(p, "section", null, "shop-linux");
  const desktopButton = btn(
    toolbar,
    "Desktop apps",
    () => browse(false),
    LayoutGrid,
  );
  const installedButton = btn(toolbar, "Installed", () => browse(true), Check);
  const linuxButton = btn(
    toolbar,
    "Linux packages",
    () => jump(guest),
    Monitor,
  );

  phoneStore(p, toolbar, tools, me);
  installs(p, toolbar, desktop, tools, dock);
  p.showLinux = () => requestAnimationFrame(() => jump(guest));
  function jump(target) {
    const top =
      p.scrollTop +
      target.getBoundingClientRect().top -
      p.getBoundingClientRect().top -
      toolbar.offsetHeight;
    p.scrollTo({
      top,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
    });
  }
  let installedOnly = false;
  function browse(only) {
    installedOnly = only;
    paint();
    jump(desktop);
  }
  const selected = (b, on) => b.setAttribute("aria-pressed", String(on));
  function highlight() {
    const atLinux =
      guest.getBoundingClientRect().top <=
        toolbar.getBoundingClientRect().bottom + 16 ||
      (p.scrollTop > 100 && p.scrollTop + p.clientHeight >= p.scrollHeight - 2);
    selected(linuxButton, atLinux);
    selected(desktopButton, !atLinux && !installedOnly);
    selected(installedButton, !atLinux && installedOnly);
  }
  p.onscroll = highlight;
  const busy = new Set();
  function paint() {
    grid.replaceChildren();
    for (const [name, description] of catalog) {
      const installed = state.apps.includes(name);
      if (installedOnly && !installed) continue;
      const card = el(grid, "div", null, "entry");
      card.append(appIcon(name));
      const info = el(card, "div");
      el(info, "strong", name);
      el(info, "span", description);
      const actions = el(card, "div", null, "row");
      if (installed) btn(actions, "Open", () => launch(name), null, "primary");
      const button = btn(
        actions,
        installed ? "Remove" : "Install",
        async () => {
          if (busy.has(name)) return;
          busy.add(name);
          button.disabled = true;
          try {
            if (installed) {
              if (windows.has(name)) hide(windows.get(name), true);
              state.apps = state.apps.filter((a) => a !== name);
            } else {
              await packs["./apps/" + name + ".js"]();
              if (!state.apps.includes(name)) state.apps.push(name);
            }
            persist();
            dock();
          } finally {
            busy.delete(name);
            paint();
          }
        },
        null,
        installed ? "" : "primary",
      );
      button.disabled = busy.has(name);
    }
    if (!grid.childElementCount) {
      el(grid, "p", "No optional desktop apps installed.");
      btn(grid, "Browse desktop apps", () => browse(false));
    }
    highlight();
  }
  el(guest, "h2", "Linux Store");
  if (linux.enabled) {
    linux.store(guest);
    p.redrawPackages = () => guest.redrawPackages();
  } else {
    el(
      guest,
      "p",
      hostServer
        ? "Choose Server with at least 1024 MiB in System, then save and reboot for X11 and Alpine packages."
        : "Use the local edition for X11 and Alpine packages. Start the server on your computer, then open http://127.0.0.1:4180.",
    );
    if (hostServer)
      btn(guest, "Open System", () => launch("Settings")?.system());
  }
  el(
    guest,
    "p",
    "Windows installers and packages for other Linux distributions are unsupported.",
  );
  btn(
    guest,
    "CodeCrafters · open catalog ↗",
    () => me.open("https://app.codecrafters.io/catalog"),
    ExternalLink,
  );
  paint();
}
