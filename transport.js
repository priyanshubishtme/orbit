import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  Maximize,
  Repeat,
  BookmarkPlus,
  X,
  Download,
  Trash2,
  HardDriveDownload,
} from "lucide";
import { offline, size, download } from "./offline.js";
const stamp = (t) =>
  Math.floor(t / 60) + ":" + String(Math.floor(t % 60)).padStart(2, "0");
export function transport(
  video,
  screen,
  tools,
  side,
  load,
  { el, btn, notice, state, persist },
) {
  const row = el(screen, "div", null, "transport");
  const cover = el(screen, "div", null, "audio-cover");
  const art = el(cover, "div");
  for (let i = 1; i <= 32; i++)
    el(art, "i").style.height =
      20 + Math.abs(Math.sin(i * 2.31) * Math.cos(i / 7)) * 80 + "%";
  const track = el(cover, "strong");
  cover.hidden = row.hidden = true;
  const play = btn(row, "Play", () => video.play(), Play);
  const pause = btn(row, "Pause", () => video.pause(), Pause);
  const seek = el(row, "input");
  seek.type = "range";
  seek.min = 0;
  seek.step = 0.1;
  seek.ariaLabel = "Seek in recording";
  const time = el(row, "output");
  const mute = btn(row, "Mute", () => (video.muted = true), Volume2);
  const sound = btn(row, "Unmute", () => (video.muted = false), VolumeX);
  const volume = el(row, "input");
  Object.assign(volume, {
    type: "range",
    min: 0,
    max: 1,
    step: 0.02,
    value: video.volume,
    ariaLabel: "Playback volume",
  });
  volume.oninput = () => {
    video.muted = false;
    video.volume = Number(volume.value);
  };
  const loop = btn(
    row,
    "Loop",
    () => {
      video.loop = !video.loop;
      loop.ariaPressed = String(video.loop);
    },
    Repeat,
  );
  loop.ariaPressed = "false";
  if (document.fullscreenEnabled)
    btn(
      row,
      "Full screen",
      async () => {
        if (document.fullscreenElement) await document.exitFullscreen();
        else await screen.requestFullscreen();
      },
      Maximize,
    );
  const marks = el(tools.parentElement, "div", null, "row cue-list");
  const shelf = el(side, "div", null, "offline-shelf");
  side.prepend(shelf);
  let current, key;
  function sync() {
    const available = Number.isFinite(video.duration);
    seek.disabled = !available;
    seek.max = available ? video.duration : 1;
    seek.value = video.currentTime;
    time.textContent =
      stamp(video.currentTime) +
      " / " +
      (available ? stamp(video.duration) : "–");
    play.hidden = !video.paused;
    pause.hidden = video.paused;
    mute.hidden = video.muted;
    sound.hidden = !video.muted;
    volume.value = video.volume;
  }
  seek.oninput = () => (video.currentTime = Number(seek.value));
  for (const event of [
    "timeupdate",
    "play",
    "pause",
    "ended",
    "loadedmetadata",
    "volumechange",
  ])
    video.addEventListener(event, sync);
  video.onclick = () => (video.paused ? play.click() : pause.click());
  function cues() {
    marks.replaceChildren();
    for (const second of state.cues?.[key] || []) {
      const chip = el(marks, "span");
      btn(chip, stamp(second), () => (video.currentTime = second), Play);
      const remove = btn(
        chip,
        "",
        () => {
          state.cues[key] = state.cues[key].filter((t) => t !== second);
          persist();
          cues();
        },
        X,
      );
      remove.ariaLabel = "Delete marker " + stamp(second);
    }
  }
  btn(
    tools,
    "Mark point",
    () => {
      if (!video.readyState) throw Error("Wait for playback to load.");
      const list = ((state.cues ??= {})[key] ??= []);
      const at = Math.floor(video.currentTime);
      if (!list.includes(at)) list.push(at);
      list.sort((a, b) => a - b);
      persist();
      cues();
    },
    BookmarkPlus,
  );
  const keep = btn(
    tools,
    "Keep offline",
    async () => {
      if (!current) return;
      keep.disabled = true;
      try {
        await offline.save(current);
        await refresh();
        notice("Saved on this device. Export a copy before resetting.");
      } catch {
        notice("Could not save the file. Check device storage.");
      } finally {
        keep.disabled = false;
      }
    },
    HardDriveDownload,
  );
  async function refresh() {
    const files = await offline.list();
    shelf.replaceChildren();
    if (files.length === 0) return;
    el(
      shelf,
      "small",
      "ON THIS DEVICE · " + size(files.reduce((n, k) => n + k[1], 0)),
    );
    for (const id of files) {
      const item = el(shelf, "div", null, "saved-video");
      async function read() {
        const file = await offline.get(id);
        if (!file) throw Error("File no longer stored.");
        return file;
      }
      btn(item, id[0], async () => load(await read()), Play);
      btn(item, "", async () => download(await read()), Download).ariaLabel =
        "Export " + id[0];
      btn(
        item,
        "",
        async () => {
          if (!confirm("Remove the offline copy of " + id[0] + "?")) return;
          await offline.remove(id);
          await refresh();
        },
        Trash2,
      ).ariaLabel = "Remove " + id[0];
    }
  }
  refresh().catch(() => notice("Offline media storage unavailable"));
  return (file, id) => {
    if (file) {
      current = file;
      key = id;
      track.textContent = file.name;
      cues();
    }
    row.hidden = marks.hidden = !current || video.hidden;
    cover.hidden = row.hidden || !current.type.startsWith("audio/");
    sync();
  };
}
