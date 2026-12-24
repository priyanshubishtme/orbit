import { notebook } from "./notebook.js";
import { introduce } from "./companion.js";
import { proposalUI } from "./control-actions.js";
import { nativeBrowser } from "./native-browser.js";
import { command } from "./commands.js";
import { browser } from "./browser.js";
import { player, videos } from "./player.js";
import { provider } from "./provider.js";
import { tutor } from "./tutor.js";
import { lessons } from "./courses.js";
const catalog = "https://app.codecrafters.io/catalog";
const search = (q) =>
  "https://www.google.com/search?q=" + encodeURIComponent(q);
export function study(
  {
    state,
    el,
    btn,
    persist,
    go,
    launch,
    notice,
    windows,
    studySplit,
    hide,
    snap,
    focus,
    hostServer,
    apps,
    live,
  },
  me,
) {
  const notes = (state.notes ??= []);
  const saved = (state.bookmarks ??= []);
  function note(title, text) {
    notes.unshift({ title, text });
    try {
      persist();
    } catch {
      notes.shift();
      throw Error(
        "Notebook storage full. Export and remove a note before adding another.",
      );
    }
    const p = launch("Notes");
    if (p) Notes(p);
  }
  function Notes(p, index = 0) {
    notebook(p, { el, btn, note, notes, persist, notice, me }, index);
  }
  function reader(p, row, input) {
    if (!hostServer) return;
    const area = el(p, "div", null, "reference");
    const read = btn(row, "Read Wikipedia", async () => {
      if (me.focused()) return;
      if (!input.value.trim()) throw Error("Enter an article topic first");
      area.textContent = "Looking up article…";
      read.disabled = true;
      try {
        const response = await fetch("/reference", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(input.value),
        });
        if (!response.ok) {
          area.textContent =
            "No exact match. Try an article title or use web search.";
          return;
        }
        const { title, url, lines } = await response.json();
        area.replaceChildren();
        el(area, "h2", title);
        for (const line of lines) el(area, "p", line);
        btn(area, "Wikipedia contributors · source ↗", () => me.open(url));
        btn(area, "CC BY-SA 4.0 · excerpt, formatting removed ↗", () =>
          me.open("https://creativecommons.org/licenses/by-sa/4.0/"),
        );
        btn(area, "Note this source", () => note(title, url + "\n"));
        if (state.personal.tracking) {
          const sites = me.today().sites;
          sites["en.wikipedia.org"] = (sites["en.wikipedia.org"] || 0) + 1;
          persist();
        }
      } catch {
        area.textContent = "Reader unavailable. Check your local server.";
      } finally {
        read.disabled = false;
      }
    });
  }
  function play(value) {
    if (me.focused()) return notice("YouTube pauses during focus");
    const panel = launch("Player");
    panel?.playYoutube(value);
  }
  function Browser(p) {
    (window.orbitDesktop ? nativeBrowser : browser)(p, {
      state,
      focus,
      snap,
      windows,
      studySplit,
      el,
      btn,
      launch,
      me,
      persist,
      notice,
      saved,
      go,
      play,
      note,
      updatePlayer: () => windows.get("Player")?.panel.refreshFavorites?.(),
    });
  }
  function Player(p) {
    player(p, {
      el,
      btn,
      windows,
      state,
      me,
      note,
      notice,
      persist,
      studySplit,
    });
  }
  function Assistant(p) {
    introduce(p, { el, btn, launch, state, windows }, me);
    const history = el(p, "div", null, "chat-turns");
    history.setAttribute("aria-label", "Recent messages in this window");
    const remember = (prompt, reply) => {
      if (!p.isConnected) return;
      el(history, "span", prompt, "mine");
      if (reply) el(history, "span", reply);
      while (history.children.length > 10) history.firstElementChild.remove();
      history.scrollTop = history.scrollHeight;
    };
    const form = el(p, "form", null, "row");
    const q = el(form, "input");
    q.placeholder = "Ask a question or type an action…";
    q.required = true;
    q.autocomplete = "off";
    q.maxLength = 1000;
    q.setAttribute("aria-label", "Question");
    const ideas = el(p, "div", null, "nora-prompts");
    const day = me.next() || state.day || 1;
    for (const [label, phrase] of [
      ["Explain day " + day, "Explain day " + day + " with one short example."],
      [
        "Quiz me",
        "Ask one practice question about day " +
          day +
          " without giving the answer.",
      ],
      ["Plan my day", "Daily brief"],
      ...(live.engine === "Server" && live.ram >= 1024
        ? [["Linux apps", "List Linux apps"]]
        : []),
    ])
      btn(ideas, label, () => {
        q.value = phrase;
        q.dispatchEvent(new Event("input"));
        q.focus();
      });
    const response = el(p, "div", null, "local-response");
    const action = document.createElement("button");
    action.type = "submit";
    action.textContent = "Run action";
    action.className = "primary";
    action.hidden = true;
    form.append(action);
    const answer = el(p, "div", null, "action-result");
    answer.role = "status";
    const extras = el(p, "details", null, "nori-tools");
    extras.open = !window.orbitDesktop;
    el(extras, "summary", "More commands, search and notes");
    const shortcuts = el(extras, "div", null, "row assistant-ideas");
    for (const example of [
      "Daily brief",
      "My tasks",
      "Add task ",
      "Open browser",
      ...(window.orbitDesktop
        ? [
            "Open YouTube",
            "Search YouTube for ",
            "List tabs",
            "Pause video",
            "Find on page ",
            "Next tab",
            "Split Browser with Notes",
            "List apps",
          ]
        : []),
      "Play Linux",
      "Check RAM",
      ...(live.engine === "Server" && live.ram >= 1024
        ? ["Open XTerm", "Find Linux package ", "List Linux apps"]
        : []),
      "Day ",
      "Focus 25 min",
      "Note ",
    ])
      btn(shortcuts, example.trim(), () => {
        q.value = example;
        q.dispatchEvent(new Event("input"));
        q.focus();
      });
    const parse = (value = q.value) =>
      command(value, {
        me,
        go,
        apps,
        launch,
        note,
        play,
        live,
        windows,
        hide,
        snap,
        studySplit,
      });
    if (window.orbitDesktop)
      proposalUI({ p, el, btn, input: q, parse, answer });
    q.oninput = () => {
      action.hidden = !parse();
      form.classList.toggle("command", !action.hidden);
      answer.textContent = "";
    };
    const result = el(p, "div");
    p.append(extras);
    el(
      extras,
      "p",
      "External searches, Wikipedia and drafts send your text to the selected site. Local answers stay on this computer.",
    );
    const controls = el(extras, "div", null, "row");
    const value = () => {
      if (!q.value.trim()) throw Error("Enter a topic or task");
      return q.value.trim();
    };
    const lookup = btn(controls, "Find in notes & lessons", () => find());
    btn(controls, "Search web ↗", () => me.open(search(value())));
    btn(controls, "Add task", () => {
      me.addTask(value());
      notice("Added to My day");
    });
    btn(controls, "Save note", () => note(value(), ""));
    reader(extras, controls, q);
    if (hostServer)
      tutor(
        p,
        {
          el,
          btn,
          notice,
          form,
          response,
          remember,
          windowSignal: windows.get("Assistant").controller.signal,
          reset() {
            history.replaceChildren();
            answer.textContent = "";
            result.replaceChildren();
            q.value = "";
            q.dispatchEvent(new Event("input"));
            q.focus();
          },
        },
        value,
        note,
      );
    if (hostServer)
      provider(p, {
        el,
        btn,
        notice,
        question: value,
        signal: windows.get("Assistant").controller.signal,
        me,
        note,
      });
    form.onsubmit = async (e) => {
      e.preventDefault();
      try {
        const run = parse();
        answer.textContent = "";
        result.replaceChildren();
        if (!run) {
          (form.querySelector("button[type=button]") || lookup).click();
          return;
        }
        response.hidden = true;
        action.disabled = true;
        const prompt = q.value;
        const reply = await run();
        remember(prompt);
        if (typeof reply === "string") answer.textContent = reply;
        if (
          q.value === prompt &&
          windows.get("Assistant")?.classList.contains("active")
        )
          q.select();
      } catch (error) {
        answer.textContent = error.message;
      } finally {
        action.disabled = false;
      }
    };
    function find() {
      value();
      result.replaceChildren();
      const words =
        value()
          .toLowerCase()
          .match(/[\p{L}\d]+/gu)
          ?.filter(
            (w) =>
              ![
                "what",
                "how",
                "the",
                "and",
                "for",
                "does",
                "is",
                "a",
                "in",
                "to",
                "do",
                "i",
                "are",
              ].includes(w),
          ) || [];
      const entries = [
        ...notes.map((n, i) => ({ title: n.title, explanation: n.text, i })),
        ...lessons,
      ];
      const matches = entries
        .map((n) => [
          n,
          words.reduce(
            (v, w) =>
              v +
              3 * Number(n.title.toLowerCase().includes(w)) +
              Number(n.explanation.toLowerCase().includes(w)),
            0,
          ),
        ])
        .filter(([, v]) => v)
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3);
      if (!matches.length)
        el(
          result,
          "p",
          "No local matches. Try a simpler topic or search the web.",
        );
      for (const [n] of matches) {
        btn(result, n.day ? "Day " + n.day + " · " + n.title : n.title, () => {
          if (n.day) return go(n.day);
          const panel = launch("Notes");
          if (panel) Notes(panel, n.i);
        });
        el(result, "p", n.explanation.slice(0, 450));
      }
    }
    const details = el(p, "details");
    el(details, "summary", "Prepare a message");
    el(details, "p", "Opens a draft for your review. You choose when to send.");
    const to = el(details, "input");
    to.placeholder = "Email or international phone";
    const body = el(details, "textarea");
    body.placeholder = "Message";
    const send = (mail) => {
      const dest = to.value.trim();
      if (
        !body.value.trim() ||
        !(mail ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/ : /^\+?\d{7,15}$/).test(dest)
      )
        throw Error("Check recipient and message");
      const text = encodeURIComponent(body.value);
      me.open(
        mail
          ? "https://mail.google.com/mail/?view=cm&fs=1&to=" +
              encodeURIComponent(dest) +
              "&body=" +
              text
          : "https://wa.me/" + dest.replace("+", "") + "?text=" + text,
      );
    };
    btn(details, "Gmail draft ↗", () => send(true));
    btn(details, "WhatsApp draft ↗", () => send(false));
  }
  function resources(page, l) {
    const row = el(page, "div", null, "row resources");
    btn(row, "Lesson note", () =>
      note("Day " + l.day + " · " + l.title, l.task + "\n\n"),
    );
    btn(
      row,
      "Split with Notes",
      () => studySplit("Academy"),
      null,
      "study-split",
    );
    const v =
      videos[
        l.day <= 5
          ? 0
          : l.day <= 15
            ? 1
            : l.day <= 20
              ? 2
              : l.day <= 25
                ? 0
                : l.day <= 30
                  ? 3
                  : l.day >= 71 && l.day <= 80
                    ? 4
                    : 5
      ];
    if (!me.focused()) {
      btn(row, "YouTube · " + v[0], () => play(v[1]));
      btn(row, "CodeCrafters ↗", () =>
        me.open(
          l.day >= 31 && l.day <= 40
            ? "https://app.codecrafters.io/courses/shell/overview"
            : l.day >= 41 && l.day <= 50
              ? "https://app.codecrafters.io/courses/redis/overview"
              : catalog,
        ),
      );
    }
  }
  return { Notes, Browser, Player, Assistant, resources, note };
}
