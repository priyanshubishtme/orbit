import { Play, Pause, SkipForward, Music, RotateCcw } from "lucide";
import { offline } from "../offline.js";
import "./keys.css";
const code = [
  "return input.trim()",
  "echo hello | cat",
  "const size = 64",
  "window.focus()",
  "cd projects",
  "function boot() {}",
];
// Short original verses. Each line is a typing round.
const tracks = [
  {
    title: "After the rain",
    bpm: 84,
    bass: [48, 45, 41, 43],
    tune: [64, 67, 69, 67, 64, 60, 62, 64, 65, 69, 72, 69, 67, 62, 59, 62],
    lines: [
      "Street lights swim in silver lanes",
      "One warm window holds the rain",
      "I take the long way home tonight",
      "Every puddle borrowed light",
    ],
  },
  {
    title: "Paper stars",
    bpm: 108,
    bass: [50, 46, 53, 48],
    tune: [65, 69, 74, 76, 74, 70, 65, 62, 65, 69, 72, 77, 76, 72, 67, 64],
    lines: [
      "Fold the corners of the sky",
      "Let the paper planets fly",
      "Leave a little room for Mars",
      "On my desk a field of stars",
    ],
  },
];
export default function keys(root, { initial, store, signal, toast, el, btn }) {
  const page = el(root, "section", null, "key-room");
  const header = el(page, "div", null, "row");
  el(header, "small", "KEYS   /   PRACTICE");
  const mode = el(header, "select");
  mode.ariaLabel = "Typing exercise";
  for (const label of ["Code sprint", "Song lines", "My text"])
    mode.add(new Option(label));
  const score = el(header, "p");
  const custom = el(page, "textarea");
  custom.hidden = true;
  custom.ariaLabel = "Practice text";
  custom.maxLength = 8000;
  custom.placeholder = "Paste your own notes or lyrics, one line per round";
  const card = el(page, "div", null, "key-card");
  const progress = el(card, "progress");
  const line = el(card, "pre");
  const box = el(card, "input");
  box.ariaLabel = "Type the line";
  box.autocomplete = "off";
  box.spellcheck = false;
  const row = el(card, "div", null, "row");
  const status = el(row, "small");
  status.role = "status";
  const music = el(page, "div", null, "key-sound");
  const panel = el(music, "div", null, "row");
  const song = el(panel, "select");
  song.ariaLabel = "Backing track";
  tracks.forEach((t) => song.add(new Option(t.title + " · " + t.bpm + " BPM")));
  let best = Number(initial) || 0,
    round = 0,
    start = 0,
    attempts = 0,
    misses = 0,
    lines = code;
  let audio,
    ctx,
    gain,
    url,
    interval,
    files = [];
  function paint() {
    const text = lines[round] || "";
    const right = text.startsWith(box.value);
    line.replaceChildren();
    const typed = el(line, "span", text.slice(0, box.value.length));
    typed.className = right ? "good" : "miss";
    el(line, "mark", text[box.value.length] || "");
    line.append(text.slice(box.value.length + 1));
    progress.max = lines.length || 1;
    progress.value = round + box.value.length / Math.max(text.length, 1);
    status.textContent = lines.length
      ? "Line " +
        (round + 1) +
        " of " +
        lines.length +
        "  ·  " +
        Math.round(100 * (1 - misses / Math.max(attempts, 1))) +
        "% accuracy"
      : "Add your practice text above.";
    box.disabled = !lines.length;
  }
  function next() {
    box.value = "";
    start = 0;
    attempts = misses = 0;
    paint();
  }
  function reset() {
    custom.hidden = mode.selectedIndex !== 2;
    lines = !custom.hidden
      ? custom.value
          .split(/\r?\n/)
          .flatMap((s) => s.trim().match(/.{1,92}/gu) || [])
      : mode.selectedIndex === 0
        ? code
        : tracks[song.selectedIndex % tracks.length].lines;
    round = 0;
    next();
    score.textContent = "Best " + best + " WPM";
  }
  mode.onchange = custom.oninput = reset;
  btn(
    row,
    "Restart",
    () => {
      reset();
      box.focus();
    },
    RotateCcw,
  );
  btn(
    row,
    "Skip",
    () => {
      if (lines.length) round = (round + 1) % lines.length;
      next();
      box.focus();
    },
    SkipForward,
  );
  box.onpaste = (e) => e.preventDefault();
  box.oninput = (e) => {
    if (!start) start = performance.now();
    if (!e.inputType?.includes("delete")) {
      attempts++;
      if (!lines[round].startsWith(box.value)) misses++;
    }
    paint();
    if (box.value !== lines[round]) return;
    const elapsed = performance.now() - start;
    const wpm =
      elapsed >= 400
        ? Math.round(((box.value.length - 1) * 12000) / elapsed)
        : 0;
    best = Math.max(best, wpm);
    store(best);
    score.textContent =
      wpm +
      " WPM   ·   Best " +
      best +
      " WPM   ·   " +
      Math.round(100 * (1 - misses / Math.max(attempts, 1))) +
      "%";
    round = (round + 1) % lines.length;
    next();
  };
  const play = btn(
    panel,
    "Play",
    async () => {
      const i = song.selectedIndex;
      stop();
      if (i < tracks.length) {
        ctx ??= new AudioContext();
        await ctx.resume();
        if (signal.aborted) return;
        gain = ctx.createGain();
        gain.gain.value = +volume.value;
        gain.connect(ctx.destination);
        const { bpm, tune, bass } = tracks[i];
        let beat = 0;
        const tone = (midi, length, peak) => {
          const osc = ctx.createOscillator(),
            env = ctx.createGain(),
            now = ctx.currentTime;
          osc.type = "sine";
          osc.frequency.value = 440 * 2 ** ((midi - 69) / 12);
          env.gain.setValueAtTime(0, now);
          env.gain.linearRampToValueAtTime(peak, now + 0.02);
          env.gain.exponentialRampToValueAtTime(0.0001, now + length);
          osc.connect(env).connect(gain);
          osc.start();
          osc.stop(now + length);
        };
        const tick = () => {
          tone(tune[beat % 16], 0.74, 0.24);
          if (beat % 4 === 0) tone(bass[(beat / 4) % 4], 1.35, 0.33);
          beat++;
        };
        tick();
        interval = setInterval(tick, 30000 / bpm);
      } else {
        const value = files[i - tracks.length];
        const file = Array.isArray(value) ? await offline.get(value) : value;
        if (signal.aborted) return;
        if (!file) throw Error("That recording was removed.");
        audio = new Audio((url = URL.createObjectURL(file)));
        audio.volume = +volume.value;
        audio.loop = true;
        try {
          await audio.play();
        } catch {
          stop();
          toast("Choose a playable audio file.");
          return;
        }
      }
      play.hidden = true;
      pause.hidden = false;
      music.classList.add("playing");
      box.focus();
    },
    Play,
    "primary",
  );
  const pause = btn(panel, "Stop", stop, Pause);
  pause.hidden = true;
  function stop() {
    clearInterval(interval);
    gain?.disconnect();
    gain = null;
    audio?.pause();
    audio = null;
    if (url) URL.revokeObjectURL(url);
    url = null;
    pause.hidden = true;
    play.hidden = false;
    music.classList.remove("playing");
  }
  const volume = el(panel, "input");
  Object.assign(volume, {
    type: "range",
    ariaLabel: "Music volume",
    min: 0,
    max: 1,
    step: 0.01,
    value: 0.3,
  });
  volume.oninput = () => {
    if (gain) gain.gain.value = +volume.value;
    if (audio) audio.volume = +volume.value;
  };
  const file = el(music, "input");
  file.type = "file";
  file.accept = "audio/*";
  file.hidden = true;
  const bottom = el(music, "div", null, "row");
  btn(bottom, "Import music", () => file.click(), Music);
  const hint = el(
    bottom,
    "small",
    "Instrumental loops · choose Song lines to type along",
  );
  song.onchange = () => {
    stop();
    if (mode.selectedIndex === 1 && song.selectedIndex >= tracks.length)
      mode.selectedIndex = 2;
    if (mode.selectedIndex === 1 || mode.selectedIndex === 2) reset();
    hint.textContent =
      song.selectedIndex >= tracks.length
        ? "Choose My text to type along to your recording."
        : "Original instrumental with four practice lines";
  };
  file.onchange = () => {
    if (!file.files.length) return;
    files.push(file.files[0]);
    song.add(new Option(file.files[0].name));
    song.selectedIndex = song.length - 1;
    song.onchange();
    file.value = "";
  };
  offline
    .list()
    .then((keys) =>
      keys
        .filter((k) => k[3].startsWith("audio/"))
        .forEach((k) => {
          song.add(new Option("Offline · " + k[0]));
          files.push(k);
        }),
    )
    .catch(() => {});
  signal.addEventListener(
    "abort",
    () => {
      stop();
      ctx?.close();
    },
    { once: true },
  );
  root.suspend = stop;
  reset();
  box.focus();
}
