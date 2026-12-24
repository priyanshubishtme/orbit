import { wallpaper } from "./art.js";
import { sky } from "./sky.js";
const original = ["Bloom", "Lagoon", "Ember"];
const sheets = new Map();
const palette = {
  Light: ["#faf9f5", "#6562d7", "#262d43"],
  Dark: ["#1b2033", "#adcaff", "#f5f2ea"],
  Tide: ["#102a33", "#81e4c8", "#e4fff8"],
  Rose: ["#fffbfa", "#923f63", "#422d40"],
};
function image(name) {
  if (name === "Night") return "url('/night.png')";
  if (!original.includes(name)) return "";
  if (!sheets.has(name))
    sheets.set(name, "url(" + wallpaper(original.indexOf(name)) + ")");
  return sheets.get(name);
}
export function background(name) {
  const scene = document.querySelector("#sky");
  const art = image(name);
  scene.hidden = !!art;
  document.body.style.backgroundImage = art || "none";
  if (!art) {
    const scale =
      document.body.dataset.efficient === "true"
        ? Math.min(1, 960 / innerWidth, 640 / innerHeight)
        : 1;
    sky(
      name,
      scene,
      Math.ceil(innerWidth * scale),
      Math.ceil(innerHeight * scale),
    );
  } else if (scene.width > 1) scene.width = scene.height = 1;
}
export function looks(p, select, el, btn, key) {
  const area = el(p, "div", null, "samples " + key);
  const update = () =>
    Array.from(area.children).forEach((b, i) =>
      b.setAttribute("aria-pressed", String(select.selectedIndex === i)),
    );
  for (const { value } of select.options) {
    const b = btn(area, value, () => {
      select.value = value;
      select.dispatchEvent(new Event("change"));
    });
    const sample = document.createElement("span");
    b.prepend(sample);
    if (key === "theme") {
      const [bg, accent, fg] = palette[value];
      sample.style.cssText =
        "background:" + bg + ";color:" + fg + ";--swatch:" + accent;
      sample.textContent = "Aa";
    } else if (image(value)) {
      sample.style.backgroundImage = image(value);
    } else {
      const canvas = el(sample, "canvas");
      sky(value, canvas, 220, 130);
    }
  }
  select.addEventListener("change", update);
  update();
}
