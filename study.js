import { browser } from "./browser.js";
import { youtubeId } from "./youtube.js";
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
  function play(value) {
    if (me.focused()) return notice("YouTube pauses during focus");
    const panel = launch("Player");
    panel?.playYoutube(value);
  }
  function Browser(p) {
    browser(p, { el, btn, launch, me, persist, notice, saved, go, play, note });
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
    const youtubeInput = el(p, "input");
    youtubeInput.placeholder = "YouTube video URL or ID";
    youtubeInput.setAttribute("aria-label", "YouTube video URL or ID");
    const frame = el(p, "iframe");
    frame.hidden = true;
    frame.title = "YouTube video";
    frame.allow =
      "accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture; web-share";
    frame.allowFullscreen = true;
    frame.style.cssText = "width:100%;aspect-ratio:16/9;border:0";
    function playYoutube(value) {
      const id = youtubeId(value);
      if (!id) return notice("Paste a valid YouTube video URL or ID.");
      if (me.focused())
        return notice("External links are paused during focus.");
      youtubeInput.value = id;
      frame.src = "https://www.youtube-nocookie.com/embed/" + id;
      frame.hidden = false;
    }
    p.playYoutube = playYoutube;
    btn(p, "Play here", () => playYoutube(youtubeInput.value));
    btn(p, "Stop YouTube", () => {
      frame.src = "about:blank";
      frame.hidden = true;
    });
    windows.get("Player").controller.signal.addEventListener("abort", () => {
      frame.src = "about:blank";
    });
    const watchYoutube = setInterval(() => {
      if (!frame.hidden && (me.focused() || windows.get("Player").hidden)) {
        frame.src = "about:blank";
        frame.hidden = true;
      }
    }, 1000);
    windows
      .get("Player")
      .controller.signal.addEventListener("abort", () =>
        clearInterval(watchYoutube),
      );

    btn(p, "Open on YouTube", () => {
      const id = youtubeId(youtubeInput.value);
      if (!id) return notice("Paste a valid YouTube video URL or ID.");
      me.open("https://www.youtube.com/watch?v=" + id);
    });
    el(
      p,
      "p",
      "Some videos cannot be embedded. Use Open on YouTube if playback fails.",
    );
    for (const [title, id] of videos)
      btn(p, "Play " + title + " here", () => playYoutube(id));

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
  return { Notes, Browser, Player, Assistant, resources };
}
