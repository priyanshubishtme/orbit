import {
  PictureInPicture2,
  Play,
  ExternalLink,
  NotebookPen,
  ListVideo,
  Music2,
} from "lucide";
import { youtubeId, youtubeStart } from "./youtube.js";
import "./player.css";
import { transport } from "./transport.js";

export const videos = [
  ["Linux for beginners", "sWbUDq4S6Y8", "freeCodeCamp"],
  ["Operating systems", "26QPDBe-NB8", "Crash Course"],
  ["Registers and RAM", "fpnE6UAfbtU", "Crash Course"],
  ["Networking fundamentals", "fQbBPa0ADvs", "freeCodeCamp"],
  ["HTML from scratch", "kUMe1FH4CHE", "freeCodeCamp"],
  ["CS50 Python · functions and variables", "JP7ITIXGpHk", "Harvard CS50"],
];

export function player(
  p,
  { el, btn, windows, state, me, note, notice, persist, studySplit },
) {
  const w = windows.get("Player");
  const stage = el(p, "div", null, "watch");
  const side = el(p, "div", null, "watch-list");
  const head = el(stage, "div", null, "row");
  el(head, "small", "STUDY PLAYER");
  const local = el(head, "label", "Local files", "pick-media");
  const choose = el(local, "input");
  choose.type = "file";
  choose.accept = "video/*,audio/*";
  choose.multiple = true;
  btn(
    head,
    "Split with Notes",
    () => studySplit("Player"),
    NotebookPen,
    "study-split",
  );
  const bar = el(stage, "form", null, "row video-search");
  const input = el(bar, "input");
  input.type = "search";
  input.placeholder = "Paste a YouTube link or video ID";
  input.setAttribute("aria-label", "YouTube video URL or ID");
  el(bar, "button", "Play here", "primary");
  bar.onsubmit = (e) => {
    e.preventDefault();
    playYoutube(input.value);
  };
  const screen = el(stage, "div", null, "screen");
  const video = el(screen, "video");
  video.controls = false;
  video.playsInline = true;
  video.hidden = true;
  const frame = el(screen, "iframe");
  frame.hidden = true;
  frame.title = "YouTube video";
  frame.referrerPolicy = "strict-origin-when-cross-origin";
  frame.allow = "autoplay; encrypted-media; picture-in-picture; fullscreen";
  frame.allowFullscreen = true;
  const splash = el(screen, "div", null, "splash");
  btn(
    splash,
    "Play Linux for beginners",
    () => playYoutube(videos[0][1]),
    Play,
  );
  const title = el(stage, "h2");
  const tools = el(stage, "div", null, "row");
  const actions = el(stage, "div", null, "row");
  const hint = el(stage, "p");
  hint.role = "status";
  const controls = transport(video, screen, tools, side, load, {
    el,
    btn,
    notice,
    state,
    persist,
  });
  const history = (state.media ??= {});
  const files = el(side, "div");
  const library = el(side, "div", null, "saved-videos");
  const filter = el(side, "input");
  filter.placeholder = "Search lessons or YouTube";
  filter.type = "search";
  filter.setAttribute("aria-label", "Find a study video");
  const searchVideos = btn(
    side,
    "Search YouTube",
    () => {
      const query = filter.value.trim();
      if (!query) throw Error("Enter a video title first.");
      me.open(
        "https://www.youtube.com/results?search_query=" +
          encodeURIComponent(query),
      );
    },
    ExternalLink,
  );
  const results = el(side, "small");
  function filterVideos() {
    const words = filter.value.toLowerCase().trim().split(/\s+/);
    let count = 0;
    for (const [, button] of rows) {
      button.hidden = !words.every((word) =>
        button.textContent.toLowerCase().includes(word),
      );
      if (!button.hidden) count++;
    }
    searchVideos.hidden = results.hidden = !filter.value.trim();
    results.textContent = count
      ? count + " in playlist"
      : "No matching lessons";
  }
  filter.oninput = filterVideos;
  filter.onkeydown = (e) => {
    if (e.key !== "Enter") return;
    const first = rows.find(([, button]) => !button.hidden);
    if (first) first[1].click();
    else searchVideos.click();
  };
  el(side, "small", "STUDY PLAYLIST");
  const rows = [];
  let url, key, active, activeLink, timer;
  const selected = () =>
    rows.forEach(([id, button]) =>
      button.setAttribute("aria-pressed", String(id === active)),
    );
  function favorites() {
    library.replaceChildren();
    const saved = (state.bookmarks || []).filter((link) => youtubeId(link));
    if (!saved.length) return;
    el(library, "small", "SAVED VIDEOS");
    for (const link of saved) {
      const { id, start } = watch(link);
      const title = videos.find((v) => v[1] === id)?.[0] || id;
      const row = el(library, "div", null, "saved-video");
      btn(
        row,
        title + (start ? " · " + start + "s" : ""),
        () => playYoutube(link),
        Play,
      );
      const remove = btn(row, "×", () => {
        const index = state.bookmarks.indexOf(link);
        if (index >= 0) state.bookmarks.splice(index, 1);
        persist();
        favorites();
        windows.get("Browser")?.panel.refreshFavorites?.();
      });
      remove.setAttribute("aria-label", "Remove " + title + " from favorites");
    }
  }
  p.refreshFavorites = favorites;
  function empty() {
    tools.hidden = actions.hidden = true;
    frame.hidden = video.hidden = true;
    splash.hidden = false;
    title.textContent = "Choose a lesson or open a local file";

    hint.textContent =
      "Open local files and choose Keep offline to save a device copy. YouTube playback needs internet.";
  }
  function stopYoutube() {
    clearTimeout(timer);
    frame.src = "about:blank";
    frame.hidden = true;
    active = null;
    selected();
    if (url) {
      title.textContent = key.split(" / ")[0];
      video.hidden = tools.hidden = false;
      actions.hidden = splash.hidden = true;
      hint.textContent = "";
    } else empty();
    controls();
  }
  function watch(value) {
    const id = youtubeId(value);
    if (!id) throw Error("Paste a valid YouTube video URL or ID.");
    const start = youtubeStart(value);
    return {
      id,
      start,
      link:
        "https://www.youtube.com/watch?v=" +
        id +
        (start ? "&t=" + start + "s" : ""),
    };
  }
  function playYoutube(value) {
    if (me.focused()) return notice("YouTube pauses during focus.");
    if (me.siteBlocked?.("www.youtube.com"))
      return notice("YouTube daily limit reached");
    let item;
    try {
      item = watch(value);
    } catch (e) {
      return notice(e.message);
    }
    video.pause();
    active = item.id;
    activeLink = item.link;
    selected();
    input.value = item.link;
    title.textContent =
      videos.find(([_, id]) => id === active)?.[0] || "YouTube video";
    frame.hidden = actions.hidden = false;
    video.hidden = tools.hidden = splash.hidden = true;
    controls();
    hint.textContent = "Loading YouTube…";
    clearTimeout(timer);
    const fallback = () =>
      (hint.textContent = window.orbitDesktop
        ? "For full YouTube controls choose Watch in Browser."
        : "Press play in the video. If it’s blocked, choose Open on YouTube.");
    timer = setTimeout(fallback, 10000);
    frame.onload = () => {
      if (active) {
        clearTimeout(timer);
        fallback();
      }
    };
    me.visit(item.link);
    frame.src =
      "https://www.youtube-nocookie.com/embed/" +
      active +
      (item.start ? "?start=" + item.start : "");
    stage.scrollTop = 0;
    p.scrollTop = 0;
  }
  p.playYoutube = playYoutube;
  p.site = () => (active ? "www.youtube.com" : null);
  p.suspend = () => {
    if (active) stopYoutube();
    video.pause();
  };
  const external = btn(
    bar,
    window.orbitDesktop ? "Watch in Browser" : "Open on YouTube",
    () => me.open(watch(input.value).link),
    ExternalLink,
  );
  external.type = "button";
  if (window.orbitDesktop)
    btn(
      actions,
      "Open full video",
      () => {
        const link = activeLink;
        stopYoutube();
        me.open(link);
      },
      Play,
    );
  btn(actions, "Stop YouTube", stopYoutube);
  btn(
    actions,
    "Video note",
    () => note(title.textContent, activeLink + "\n"),
    NotebookPen,
  );
  btn(
    actions,
    "Save video",
    () => {
      const saved = (state.bookmarks ??= []);
      const link = activeLink;
      if (!saved.includes(link)) saved.unshift(link);
      persist();
      favorites();
      windows.get("Browser")?.panel.refreshFavorites?.();
      notice("Saved in Browser favorites");
    },
    ListVideo,
  );
  function load(file) {
    stopYoutube();
    video.pause();
    if (url) URL.revokeObjectURL(url);
    key = file.name + " / " + file.size + " / " + file.lastModified;
    title.textContent = file.name;
    splash.hidden = true;
    video.hidden = tools.hidden = false;
    hint.textContent = "Opening file…";
    const current = (url = URL.createObjectURL(file));
    video.onloadedmetadata = () => {
      if (url !== current) return;
      const saved = history[key] ?? history[file.name + " / " + file.size] ?? 0;
      video.currentTime = saved < video.duration ? saved : 0;
      video.playbackRate = +speed.value;
      if (!active && !w.hidden) {
        hint.textContent = "";
        video.play().catch(() => {
          if (!active) hint.textContent = "Press play to start.";
        });
      }
    };
    video.src = url;
    controls(file, key);
  }
  video.ontimeupdate = () => {
    if (!key || !video.readyState || video.currentSrc !== url) return;
    const seconds = video.ended ? 0 : Math.floor(video.currentTime);
    if (history[key] !== seconds) {
      history[key] = seconds;
      persist();
    }
  };
  video.onerror = () => {
    if (!active)
      hint.textContent =
        "This format cannot play here. Try a different video or audio file.";
  };
  choose.onchange = () => {
    const queue = Array.from(choose.files);
    if (!queue.length) return;
    files.replaceChildren();
    el(files, "small", "LOCAL QUEUE");
    for (const file of queue) btn(files, file.name, () => load(file), Music2);
    load(queue[0]);
    choose.value = "";
  };
  for (const s of [-10, 10])
    btn(tools, (s > 0 ? "+" : "") + s + " s", () => {
      video.currentTime = Math.min(
        video.duration,
        Math.max(0, video.currentTime + s),
      );
    });
  if (document.pictureInPictureEnabled)
    btn(
      tools,
      "Picture in picture",
      async () => {
        if (document.pictureInPictureElement === video)
          return document.exitPictureInPicture();
        if (!video.videoWidth) throw Error("Choose a playable video first.");
        await video.requestPictureInPicture();
      },
      PictureInPicture2,
    );
  const speed = el(tools, "select");
  speed.setAttribute("aria-label", "Playback rate");
  for (const v of [0.5, 0.75, 1, 1.25, 1.5, 1.75, 2])
    speed.add(new Option(v + "×", v, v === 1, v === 1));
  speed.onchange = () => (video.playbackRate = +speed.value);
  btn(
    tools,
    "Timestamp note",
    () =>
      note(
        title.textContent,
        Math.floor(video.currentTime / 60) +
          ":" +
          String(Math.floor(video.currentTime % 60)).padStart(2, "0") +
          " · ",
      ),
    NotebookPen,
  );
  for (const [t, id, source] of videos) {
    const b = btn(side, "", () => playYoutube(id), Play);
    b.setAttribute("aria-label", "Play " + t + " here");
    const info = el(b, "span", t);
    el(info, "small", source);
    rows.push([id, b]);
  }
  favorites();
  filterVideos();
  empty();
  w.controller.signal.addEventListener("abort", () => {
    clearTimeout(timer);
    frame.src = "about:blank";
    video.pause();
    if (url) URL.revokeObjectURL(url);
  });
}
