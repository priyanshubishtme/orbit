import { tutor } from "./tutor.js";
import { lessons } from "./courses.js";
const videos = [
  ["Linux for beginners", "sWbUDq4S6Y8"],
  ["Operating systems", "26QPDBe-NB8"],
  ["Registers and RAM", "fpnE6UAfbtU"],
  ["Networking fundamentals", "fQbBPa0ADvs"],
  ["HTML from scratch", "kUMe1FH4CHE"],
  ["CS50 Python · functions and variables", "JP7ITIXGpHk"],
];
const catalog = "https://app.codecrafters.io/catalog";
const search = (q) =>
  "https://www.google.com/search?q=" + encodeURIComponent(q);
export function study(
  { state, el, btn, persist, go, launch, notice, windows, hostServer },
  me,
) {
  const notes = (state.notes ??= []);
  const saved = (state.bookmarks ??= []);
  function note(title, text) {
    notes.unshift({ title, text });
    persist();
    const p = launch("Notes");
    if (p) Notes(p);
  }
  function Notes(p, index = 0) {
    p.replaceChildren();
    const tools = el(p, "div", null, "row");
    btn(tools, "New note", () => note("Untitled", ""), null, "primary");
    const q = el(tools, "input");
    q.placeholder = "Find a note";
    const list = el(p, "div", null, "notelist");
    const show = () => {
      list.replaceChildren();
      notes.forEach((n, i) => {
        if (
          (n.title + " " + n.text).toLowerCase().includes(q.value.toLowerCase())
        )
          btn(
            list,
            n.title || "Untitled",
            () => Notes(p, i),
            null,
            i === index ? "primary" : "",
          );
      });
    };
    q.oninput = show;
    show();
    const n = notes[index];
    if (!n)
      return el(p, "p", "Start a new note, or collect a prompt from Academy.");
    const title = el(p, "input");
    title.value = n.title;
    title.setAttribute("aria-label", "Note title");
    const box = el(p, "textarea");
    box.value = n.text;
    box.placeholder = "Write your thoughts…";
    title.oninput = () => {
      n.title = title.value;
      persist();
      show();
    };
    box.oninput = () => {
      n.text = box.value;
      persist();
    };
    const footer = el(p, "div", null, "row");
    el(footer, "small", "Saved on this device");
    btn(footer, "Make task", () => {
      me.addTask(n.title);
      notice("Added to My day");
    });
    btn(footer, "Delete note", () => {
      if (confirm("Delete this note?")) {
        notes.splice(index, 1);
        persist();
        Notes(p);
      }
    });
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
  function Browser(p) {
    el(p, "small", "BROWSER   /   STUDY LINKS");
    el(p, "h1", "Where next?");
    const form = el(p, "form", null, "row");
    const addr = el(form, "input");
    addr.placeholder = "Search the web or enter an HTTPS address";
    addr.required = true;
    const url = () => {
      const s = addr.value.trim();
      if (!s) throw Error("Enter a search or website");
      if (!/^[^\s/]+\.[^\s]+$/.test(s) && !s.startsWith("https://"))
        return search(s);
      return new URL(s.startsWith("https://") ? s : "https://" + s).href;
    };
    el(form, "button", "Open ↗", "primary");
    form.onsubmit = (e) => {
      e.preventDefault();
      try {
        me.open(url());
      } catch (e) {
        notice(e.message);
      }
    };
    const bar = el(p, "div", null, "row");
    btn(bar, "Bookmark", () => {
      const u = new URL(url());
      if (u.protocol !== "https:" || u.username || u.password)
        throw Error("Use an HTTPS address without credentials");
      if (!saved.includes(u.href)) saved.unshift(u.href);
      persist();
      draw();
    });
    btn(bar, "Take notes", () => launch("Notes"));
    el(
      p,
      "p",
      "Links open in a separate tab. For browsing in the Linux terminal, install Links in the server Store and run links https://example.org.",
    );
    reader(p, bar, addr);
    const list = el(p, "div");
    function draw() {
      list.replaceChildren();
      for (const [title, url] of [
        ["CodeCrafters", catalog],
        ["Python documentation", "https://docs.python.org/3/"],
        [
          "MDN web guides",
          "https://developer.mozilla.org/en-US/docs/Learn_web_development",
        ],
        ["Alpine packages", "https://pkgs.alpinelinux.org/"],
        ...saved.map((s) => [s, s]),
      ]) {
        const r = el(list, "div", null, "row entry");
        btn(r, title + " ↗", () => me.open(url));
        if (title === url)
          btn(r, "Forget", () => {
            saved.splice(saved.indexOf(url), 1);
            persist();
            draw();
          });
      }
    }
    draw();
  }
  function Player(p) {
    const head = el(p, "div", null, "row");
    el(head, "strong", "Study player");
    const choose = el(head, "input");
    choose.type = "file";
    choose.accept = "video/*,audio/*";
    choose.multiple = true;
    const video = el(p, "video");
    video.controls = true;
    video.playsInline = true;
    video.poster = "/night.png";
    const tools = el(p, "div", null, "row");
    const history = (state.media ??= {});
    let url, key;
    const queue = el(p, "div");
    function load(file) {
      if (url) URL.revokeObjectURL(url);
      key = file.name + " / " + file.size;
      url = URL.createObjectURL(file);
      video.src = url;
      video.onloadedmetadata = () => {
        video.currentTime = history[key] || 0;
        video.play().catch(() => {});
      };
    }
    video.ontimeupdate = () => {
      if (key && video.readyState) {
        history[key] = video.ended ? 0 : Math.floor(video.currentTime);
        persist();
      }
    };
    video.onerror = () => notice("This format cannot play in your browser");
    choose.onchange = () => {
      queue.replaceChildren();
      for (const f of choose.files) btn(queue, f.name, () => load(f));
      if (choose.files.length) load(choose.files[0]);
    };
    windows.get("Player").controller.signal.addEventListener("abort", () => {
      video.pause();
      if (url) URL.revokeObjectURL(url);
    });
    for (const s of [-10, 10])
      btn(tools, (s > 0 ? "+" : "") + s + " s", () => {
        if (!url) throw Error("Choose a local file first");
        video.currentTime = Math.max(0, video.currentTime + s);
      });
    const speed = el(tools, "select");
    speed.setAttribute("aria-label", "Playback rate");
    for (const v of [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2])
      speed.add(new Option(v + "×", v, false, v === 1));
    speed.onchange = () =>
      (video.defaultPlaybackRate = video.playbackRate = +speed.value);
    btn(tools, "Timestamp note", () => {
      if (!key) throw Error("Choose a local file first");
      note(
        key.split(" / ")[0],
        Math.floor(video.currentTime / 60) +
          ":" +
          String(Math.floor(video.currentTime % 60)).padStart(2, "0") +
          " · ",
      );
    });
    el(p, "h2", "On YouTube");
    for (const [title, id] of videos)
      btn(p, title + " ↗", () =>
        me.open("https://www.youtube.com/watch?v=" + id),
      );
  }
  function Assistant(p) {
    el(p, "small", "ORBIT ASSISTANT  /  LOCAL");
    el(p, "h1", "What are you working on?");
    el(
      p,
      "p",
      "Local answers run on this computer. Web searches, Wikipedia and drafts send the text you enter to the selected site.",
    );
    const form = el(p, "form", null, "row");
    const q = el(form, "input");
    q.placeholder = "Ask about processes, memory, Python…";
    q.required = true;
    q.setAttribute("aria-label", "Question");
    const response = el(p, "div", null, "local-response");
    const result = el(p, "div");
    const controls = el(p, "div", null, "row");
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
    reader(p, controls, q);
    if (hostServer) tutor(p, { el, btn, notice, form, response }, value, note);
    form.onsubmit = (e) => {
      e.preventDefault();
      (form.querySelector("button") || lookup).click();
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
      btn(row, "YouTube · " + v[0] + " ↗", () =>
        me.open("https://www.youtube.com/watch?v=" + v[1]),
      );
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
  return { Notes, Browser, Player, Assistant, resources };
}
