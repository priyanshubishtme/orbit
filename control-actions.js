// The model can select one of these exact actions. It never generates code,
// URLs, shell commands, arguments or instructions to be executed on a site.
export const choices = [
  "Open Browser",
  "Open YouTube",
  "New tab",
  "Next tab",
  "Previous tab",
  "Go back",
  "Go forward",
  "Reload page",
  "Bookmark this page",
  "Play video",
  "Pause video",
  "Mute tab",
  "Unmute tab",
  "Scroll down",
  "Scroll up",
  "Open Files",
  "Open Editor",
  "Open Notes",
  "Open Terminal",
  "Open Linux apps",
  "Open Academy",
  "Open Settings",
  "Open Store",
  "Open Player",
  "Open My day",
  "Split Browser with Notes",
  "Split Academy with Notes",
  "Split Player with Notes",
  "Maximize Browser",
  "Minimize Browser",
  "List apps",
  "List tabs",
  "Daily brief",
  "My tasks",
  "Check RAM",
  "Next lesson",
  "No action",
];

export function commonAction(text) {
  const query = text
    .trim()
    .toLowerCase()
    .replace(/^(?:could you |can you |please )/, "")
    .replace(/[.!?]+$/, "")
    .replace(/ please$/, "");
  if (
    /^(stop|pause)(?: the| this| my)? (?:youtube )?(?:video|playback|clip)(?: for (?:a moment|a second|now))?$/.test(
      query,
    )
  )
    return "Pause video";
  if (
    /^(play|resume|continue)(?: the| this| my)? (?:youtube )?(?:video|playback|clip)$/.test(
      query,
    )
  )
    return "Play video";
  if (
    /^(?:make|expand) (?:the )?browser (?:full ?screen|bigger|as big as (?:it can be|possible))$/.test(
      query,
    )
  )
    return "Maximize Browser";
  return null;
}

const operations = new Map([
  ["new tab", "new"],
  ["open new tab", "new"],
  ["open a new tab", "new"],
  ["next tab", "next"],
  ["previous tab", "previous"],
  ["close tab", "close"],
  ["close this tab", "close"],
  ["go back", "back"],
  ["back", "back"],
  ["go forward", "forward"],
  ["forward", "forward"],
  ["reload page", "reload"],
  ["refresh page", "reload"],
  ["bookmark this page", "bookmark"],
  ["bookmark page", "bookmark"],
  ["pause", "pause"],
  ["pause video", "pause"],
  ["pause youtube", "pause"],
  ["play video", "play"],
  ["resume video", "play"],
  ["resume youtube", "play"],
  ["mute tab", "mute"],
  ["mute youtube", "mute"],
  ["unmute tab", "unmute"],
  ["unmute youtube", "unmute"],
  ["scroll up", "up"],
  ["next match", "findNext"],
  ["previous match", "findPrevious"],
  ["stop finding", "findStop"],
  ["close find", "findStop"],
  ["scroll down", "down"],
]);
const destinations = new Map([
  ["youtube", "https://www.youtube.com/"],
  ["google", "https://www.google.com/"],
  ["wikipedia", "https://en.wikipedia.org/"],
  ["codecrafters", "https://app.codecrafters.io/catalog"],
]);

export function controlAction(
  text,
  { apps, launch, windows, hide, snap, studySplit, me },
) {
  const normalized = window.orbitDesktop ? commonAction(text) : null;
  const lower = (normalized || text).toLowerCase().replace(/[.!?]$/, "");
  const name = (s) => apps.names().find((n) => n.toLowerCase() === s);
  const open = (n) => {
    if (!n) throw Error("That app isn’t available in this workspace.");
    const panel = launch(n);
    if (!panel) throw Error("Check your focus settings and app limits.");
    return panel;
  };
  if (lower === "list apps" || lower === "list open apps")
    return () => {
      const names = [...windows.values()].map(
        (w) => w.id + (w.hidden ? " (minimized)" : ""),
      );
      return names.join(" · ") || "No open apps.";
    };
  const split = /^split (browser|player|academy) with notes$/.exec(lower);
  if (split)
    return () => {
      const target = name(split[1]);
      open(target);
      studySplit(target);
    };
  const app =
    /^(maximize|minimize|restore|close|switch to|snap) (?:the )?(.+?)(?: (left|right))?$/.exec(
      lower,
    );
  if (app && name(app[2]) && (app[1] !== "snap" || app[3]))
    return () => {
      const target = name(app[2]);
      const previous = windows.get(target);
      if (app[1] === "close" || app[1] === "minimize") {
        if (!previous) throw Error(target + " is not open.");
        if (
          app[1] === "close" &&
          ["Browser", "Display", "Sketch"].includes(target) &&
          !confirm("Close " + target + " and end its session?")
        )
          return;
        hide(previous, app[1] === "close");
        return;
      }
      open(target);
      const w = windows.get(target);
      if (app[1] === "switch to") return;
      snap(w, app[1] === "snap" ? app[3] : null);
      w.classList.toggle("full", app[1] === "maximize");
    };
  if (!window.orbitDesktop) return null;
  const phrase =
    /^(?:find on (?:this )?page |find (.+?) on (?:this )?page$)(.*)$/i.exec(
      text,
    );
  if (phrase)
    return () => open("Browser").control("find", phrase[1] || phrase[2]);
  const dest = destinations.get(
    lower.replace(/^(?:go to|open|launch|start) (?:the )?/, ""),
  );
  if (dest) return () => open("Browser").openTab(dest);
  if (lower === "list tabs" || lower === "show tabs")
    return () =>
      windows.get("Browser")?.panel.tabList() || "No browser tabs open.";
  const tab = /^(?:switch to |select |go to )?tab (\d+)$/.exec(lower);
  const op = tab ? "switch" : operations.get(lower);
  if (op)
    return () => {
      const browser = open("Browser");
      if (op === "close" && !confirm("Close the active browser tab?")) return;
      browser.control(op, tab?.[1]);
    };
  const search =
    /^(?:search (youtube|google)(?: for)?|find on (youtube|google)) (.+)$/i.exec(
      text,
    );
  if (search)
    return () => {
      const q = search[3].trim();
      const base =
        (search[1] || search[2]).toLowerCase() === "youtube"
          ? "https://www.youtube.com/results?search_query="
          : "https://www.google.com/search?q=";
      open("Browser").openTab(base + encodeURIComponent(q));
    };
  const address =
    /^(?:open |visit |go to )?(\S+\.\S+?)(?: in (?:a )?new tab)?$/i.exec(text);
  if (address && !address[1].includes("@"))
    return () => {
      const browser = open("Browser");
      if (/new tab$/i.test(text)) browser.openTab(address[1]);
      else browser.navigate(address[1]);
    };
  if (lower === "play youtube" || lower === "watch youtube")
    return () => me.open("https://www.youtube.com/");
}

export function proposalUI({ el, btn, p, input, parse, answer }) {
  const row = el(p, "div", null, "row assistant-plan");
  const propose = btn(row, "Plan with local AI", async () => {
    const prompt = input.value.trim();
    if (!prompt) throw Error("Describe what you want Orbit to do.");
    const token = ++revision;
    propose.disabled = true;
    review.replaceChildren();
    info.textContent = "Choosing a local action…";
    try {
      const res = await fetch("/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "plan", prompt }),
      });
      const data = await res.json();
      if (token !== revision || !row.isConnected) return;
      if (!res.ok) throw Error(data.error || "Local model unavailable");
      const run =
        choices.includes(data.choice) &&
        data.choice !== "No action" &&
        parse(data.choice);
      if (!run)
        throw Error(
          "No supported action found. Try a specific app or browser command.",
        );
      info.textContent = "Review the proposed action";
      btn(
        review,
        "Run · " + data.choice,
        async () => {
          review.replaceChildren();
          info.textContent = "Selected · " + data.choice;
          const reply = await run();
          if (typeof reply === "string") answer.textContent = reply;
        },
        null,
        "primary",
      );
      btn(review, "Dismiss", reset);
    } catch (e) {
      if (token === revision) info.textContent = e.message;
    } finally {
      propose.disabled = false;
    }
  });
  let revision = 0;
  const info = el(row, "small");
  info.role = "status";
  const review = el(row, "div", null, "row");
  function reset() {
    revision++;
    review.replaceChildren();
    info.textContent =
      "Describe a goal, review the suggestion, then choose Run.";
  }
  input.addEventListener("input", reset);
  reset();
}
