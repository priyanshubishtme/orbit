import { controlAction } from "./control-actions.js";
import { videos } from "./player.js";
import { youtubeId } from "./youtube.js";
import { online, request } from "./machine.js";

// Only direct user input reaches the dispatcher. Model output is always plain text.
export async function memoryReport(live) {
  if (!online) throw Error("Wait for Linux to come online.");
  const [code, text] = await request(
    "test",
    "grep -E '^(MemTotal|MemAvailable):' /proc/meminfo",
  );
  const total = Number(text.match(/MemTotal:\s+(\d+)/)?.[1]);
  const available = Number(text.match(/MemAvailable:\s+(\d+)/)?.[1]);
  if (code || !total || !Number.isFinite(available))
    throw Error("Linux memory statistics are unavailable.");
  return (
    live.engine +
    " · " +
    live.ram +
    " MiB assigned. Linux reports " +
    Math.round(total / 1024) +
    " MiB usable and " +
    Math.round(available / 1024) +
    " MiB available."
  );
}

export function command(value, tools) {
  const { me, go, apps, launch, note, play, live } = tools;
  const text = value
    .trim()
    .replace(/^(?:please |can you |could you )/i, "")
    .trim();
  if (/^(?:my goals?|study path|set my goals?|learning path)$/i.test(text))
    return () => launch("Me")?.openPlan();
  if (
    /^(?:how (?:much|long) (?:have i|did i) stud(?:y|ied)(?: today)?|study time|my progress)\??$/i.test(
      text,
    )
  )
    return () => me.planSummary();
  if (/^(?:add|install) (?:an? |new )?apps?$/i.test(text))
    return () => launch("Store")?.addApp();
  const app = /^(?:open|launch|start) (?:linux )?(xterm|xcalc|xclock)$/i.exec(
    text,
  );
  const pkg =
    /^(?:find|search)(?: for)? (?:linux|alpine) (?:package |app )?([a-z0-9][a-z0-9.+_ -]{0,79})$/i.exec(
      text,
    );
  const slot = /^(?:switch to|show) linux (?:app|session) ([123])$/i.exec(text);
  if (/^list (?:open )?linux apps$/i.test(text))
    return () =>
      tools.windows
        .get("Display")
        ?.panel.linuxSessions?.()
        .map(([id, name]) => id + " · " + name)
        .join("\n") || "No Linux apps are open. Try “Open XCalc”.";
  if (app || pkg || slot)
    return () => {
      if (live.engine !== "Server" || live.ram < 1024)
        throw Error(
          "Select Server and at least 1 GiB of RAM in Settings, then reboot.",
        );
      const panel = launch("Display");
      if (!panel) throw Error("Check your focus settings and app limits.");
      if (app) panel.launchX11(app[1].toLowerCase());
      else if (pkg) panel.searchLinux(pkg[1]);
      else panel.switchLinux(Number(slot[1]));
    };
  const action = controlAction(text, tools);
  if (action) return action;
  if (/^(?:study now|start studying|let.s study|start my lesson)$/i.test(text))
    return () => me.studyNow();
  const match = (re) => text.match(re)?.[1]?.trim();
  if (
    /^(?:my (?:brief|screen time)|daily (?:plan|brief)|plan my day|screen time|where (?:did|does) my time go\??)$/i.test(
      text,
    )
  )
    return () => me.brief();
  if (/^(?:continue (?:learning|studying)|next lesson)$/i.test(text))
    return () => {
      const day = me.next();
      if (day) go(day);
      else return "Learning path complete.";
    };
  const task = match(
    /^(?:add (?:a )?(?:task|to-?do)|to-?do|task|remind me to)\s*:?\s+(.+)$/i,
  );
  if (task)
    return () => {
      if (task.length > 240) throw Error("Keep tasks under 241 characters.");
      me.addTask(task);
      return "Added to today’s tasks · " + task;
    };
  if (
    /^(?:my day|(?:list|show|read)(?: me)?(?: my)?(?: today's)? (?:tasks|to-?dos)|my tasks|to-?do list)$/i.test(
      text,
    )
  )
    return () => {
      const tasks = me.tasks();
      return tasks.length
        ? tasks
            .map((t, i) => i + 1 + ". " + (t.done ? "✓ " : "") + t.text)
            .join("\n")
        : "Your list is clear. Try “Add task Read about Linux”.";
    };
  const done = match(/^(?:complete|finish|check off) task (\d+)$/i);
  if (done)
    return () => {
      const task = me.tasks()[Number(done) - 1];
      if (!task) throw Error("Use “My tasks” to find a task number.");
      task.done = true;
      me.changed();
      return "Completed · " + task.text;
    };
  const memo = match(
    /^(?:(?:make|save|take|write) (?:a )?)?note\s*:?\s+(.+)$/i,
  );
  if (memo)
    return () => {
      note(memo.slice(0, 55), memo);
      return "Saved in Notes.";
    };
  const duration = match(
    /^(?:start )?(?:a )?focus(?: mode| session)?(?: for)? (\d+)(?:m| min| minutes?)?$/i,
  );
  if (duration || /^(?:start focus|focus mode)$/i.test(text))
    return () => {
      if (me.focused()) throw Error("A focus session is already running.");
      me.session(Number(duration || 25));
      return "Focus started.";
    };
  const day = match(/^(?:(?:open|go to|study|start) )?(?:day|lesson) (\d+)$/i);
  if (day)
    return () => {
      if (!apps.lesson(+day)) throw Error("Choose a day from 1 to 90.");
      go(+day);
    };
  if (
    /^(?:check|show|how much)(?: my)?(?: linux| guest)? (?:ram|memory)(?: is (?:free|available))?[?]?$/i.test(
      text,
    )
  )
    return () => memoryReport(live);
  const video = match(
    /^(?:open youtube and )?(?:play|watch)(?: on)?(?: youtube)? (.+?)(?: on youtube)?$/i,
  );
  if (video || (text.startsWith("https://") && youtubeId(text)))
    return () => {
      const query = video || text;
      const clip = videos.find(([title]) =>
        title.toLowerCase().includes(query.toLowerCase()),
      );
      if (clip || youtubeId(query)) {
        const link = clip?.[1] || query;
        if (window.orbitDesktop)
          return me.open(
            link.startsWith("https://")
              ? link
              : "https://www.youtube.com/watch?v=" + link,
          );
        return play(link);
      }
      if (/[:@/?#]/.test(query))
        throw Error("Use a YouTube link or a video title.");
      me.open(
        "https://www.youtube.com/results?search_query=" +
          encodeURIComponent(query),
      );
    };
  const open = match(/^(?:open|launch|start) (.+)$/i);
  if (open) {
    const target = open.toLowerCase().replace(/^the /, "");
    const site = apps
      .websiteApps()
      .find((a) => a.name.toLowerCase() === target);
    if (site) return () => apps.openSite(site.url);
    const alias = new Map([
      ["youtube", "Player"],
      ["chrome", "Browser"],
      ["web", "Browser"],
      ["to-do list", "Me"],
      ["my day", "Me"],
      ["tasks", "Me"],
      ["app store", "Store"],
      ["linux apps", "Display"],
      ["file manager", "Files"],
      ["linux", "Terminal"],
    ]);
    const name =
      alias.get(target) || apps.names().find((n) => n.toLowerCase() === target);
    if (name)
      return () => {
        if (!apps.names().includes(name))
          throw Error("Choose Server in Settings and reboot first.");
        launch(name);
      };
  }
  const query =
    match(/^(?:browse|search(?: the web)?(?: for)?|look up) (.+)$/i) ||
    (open?.includes(".") ? open : "");
  if (query)
    return () => {
      launch("Browser")?.navigate(query);
    };
  return null;
}
