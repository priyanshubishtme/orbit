// Adapted from the original Typo desktop art. Only static vector paths enter this renderer.
const paint = {
  Academy: [
    "#aa89ff",
    "#6335d5",
    '<path d="M9 26 32 14 55 26 32 39Z" fill="white"/><path d="M17 34v9q15 12 30 0v-9l-15 9Z" fill="#ebdfff"/><path d="M53 27v15" stroke="white" stroke-width="2.6"/>',
  ],
  Editor: [
    "#526578",
    "#101926",
    '<path d="M23 21 11 32l12 11M41 21l12 11-12 11" fill="none" stroke="#83f2dc" stroke-width="5" stroke-linecap="round"/><path d="M36 14 28 50" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
  ],
  Terminal: [
    "#404249",
    "#0e0e14",
    '<path d="M15 19 28 32 15 45m18-1h15" stroke="white" stroke-width="4.7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>',
  ],
  Files: [
    "#83cbff",
    "#2472ed",
    '<path d="M9 19q0-4 4-4h12l5 6h20q5 0 5 5v20H9Z" fill="#eaf9ff"/><path d="M7 26h50l-3 21q0 3-5 3H15q-5 0-5-3Z" fill="#a4e4ff"/><path d="M7 26h50" stroke="white" stroke-width="2"/>',
  ],
  Settings: [
    "#dfe6f1",
    "#727f94",
    Array.from(
      { length: 12 },
      (_, i) =>
        `<path d="M32 10v7" stroke="#414859" stroke-width="5" transform="rotate(${i * 30} 32 32)"/>`,
    ).join("") +
      '<circle cx="32" cy="32" r="15" stroke="#414859" stroke-width="6" fill="#bac5d5"/><circle cx="32" cy="32" r="8" fill="#48526c"/>',
  ],
  Store: [
    "#59c3ff",
    "#1b55e9",
    '<path d="M15 24h34l3 28H12Z" fill="#fff"/><path d="M24 23v-4a8 8 0 0 1 16 0v4" stroke="white" stroke-width="4" fill="none"/><path d="m24 32 8 12 8-12" stroke="#376fee" stroke-width="4" fill="none"/>',
  ],
  Focus: [
    "#45dbbb",
    "#03878e",
    '<circle cx="32" cy="33" r="19" fill="none" stroke="white" stroke-width="4"/><path d="M32 33V20m0 13 9 5" stroke="white" stroke-width="4" stroke-linecap="round"/>',
  ],
  Board: [
    "#ffc851",
    "#ed8336",
    '<rect x="13" y="11" width="38" height="42" rx="5" fill="white"/><path d="M27 23h15m-15 9h15m-15 9h15M19 23h3m-3 9h3m-3 9h3" stroke="#b27b39" stroke-width="3"/>',
  ],
  Sketch: [
    "#fa82b8",
    "#9820b5",
    '<path d="m13 49 3-12 25-25q3-3 7 2l3 3q3 3 0 6L26 48Z" fill="white"/><path d="m19 36 8 9m8-26 10 9" stroke="#e4629b" stroke-width="3"/>',
  ],
  Calculator: [
    "#555a6c",
    "#182136",
    '<rect x="13" y="10" width="38" height="12" rx="3" fill="#cceae5"/><path d="M14 32h9m-9 13h9m4-13h9m-9 13h9" stroke="white" stroke-width="6"/><rect x="41" y="28" width="10" height="21" rx="4" fill="#ffb346"/>',
  ],
  Documents: [
    "#76a2ff",
    "#3348b8",
    '<path d="M15 9h25l10 11v35H15Z" fill="white"/><path d="M39 9v12h11" fill="#a2c3ff"/><path d="M21 27h20M21 34h23M21 41h14" stroke="#4264d9" stroke-width="3.4" stroke-linecap="round"/>',
  ],
  Flashcards: [
    "#ffcd76",
    "#e14d49",
    '<rect x="10" y="14" width="39" height="31" rx="5" fill="#feecad" transform="rotate(-14 32 32)"/><rect x="15" y="19" width="39" height="30" rx="5" fill="white" transform="rotate(9 32 32)"/><path fill="#f37945" d="m35 22 3 8 9 4-9 3-3 9-4-9-8-3 8-4Z"/>',
  ],
  DataLab: [
    "#47d9c0",
    "#2554c0",
    '<path stroke="white" stroke-width="9" stroke-linecap="round" d="M15 47V33m16 14V16m16 31V25"/>',
  ],
  Keys: [
    "#88acf5",
    "#4b52bb",
    '<rect x="7" y="17" width="50" height="32" rx="5" fill="white"/><path d="M13 25h38M13 32h38" stroke="#5362c9" stroke-dasharray="5 2" stroke-width="5"/><path d="M21 41h22" stroke="#5362c9" stroke-width="4"/>',
  ],
  Soundscape: [
    "#484bb5",
    "#201044",
    '<path d="M12 27v11m8-19v26m8-34v42m8-28v14m8-21v28m8-19v11" stroke="#ebc5ff" stroke-width="4.4" stroke-linecap="round"/>',
  ],

  Launcher: [
    "#676993",
    "#212043",
    '<g fill="white"><rect x="13" y="13" width="16" height="16" rx="5"/><rect x="35" y="13" width="16" height="16" rx="5"/><rect x="13" y="35" width="16" height="16" rx="5"/><rect x="35" y="35" width="16" height="16" rx="5"/></g>',
  ],
  Notes: [
    "#ffd058",
    "#f3a717",
    '<rect x="11" y="10" width="42" height="45" rx="6" fill="#fffef2"/><path d="M11 21h42" stroke="#f09426" stroke-width="3"/><path d="M18 30h28m-28 8h28m-28 8h17" stroke="#cead70" stroke-width="2.4"/>',
  ],
  Me: [
    "#ffae78",
    "#ed5b69",
    '<circle cx="32" cy="22" r="10" fill="white"/><path d="M13 49c1-19 37-19 38 0Q32 61 13 49Z" fill="#fff8ef"/>',
  ],
  Browser: [
    "#60e6ff",
    "#2847dc",
    '<circle cx="32" cy="32" r="23" fill="none" stroke="#fff" stroke-width="3"/><path d="M46 16 36 36 18 48 28 27Z" fill="white"/><path d="M46 16 36 36 28 27Z" fill="#ff523c"/>',
  ],
  Player: [
    "#ff8cad",
    "#d72e64",
    '<path d="M22 15Q22 11 27 14L51 29Q55 32 51 35L27 50Q22 53 22 49Z" fill="white"/>',
  ],
  Assistant: [
    "#39dcc1",
    "#10699b",
    '<path d="M28 8Q30 29 51 31Q30 33 28 55Q26 33 6 31Q26 29 28 8Z" fill="white"/><path d="M48 6Q49 15 58 16Q49 17 48 26Q47 17 38 16Q47 15 48 6Z" fill="#ffeca6"/>',
  ],
  Display: [
    "#496078",
    "#172135",
    '<rect x="9" y="12" width="46" height="33" rx="5" fill="#b3daff"/><path d="M12 41 27 24 36 34 43 27 52 41" fill="#5087ec"/><path d="M31 45v6m-10 1h22" stroke="white" stroke-width="4" stroke-linecap="round"/>',
  ],
  "Study room": [
    "#81e5cd",
    "#247b85",
    '<path d="M10 31 32 13l22 18v22H10Z" fill="#e8fff4"/><path d="M18 28h28v25H18Z" fill="#51b59c"/><rect x="25" y="32" width="14" height="21" rx="4" fill="#ffffff"/><circle cx="32" cy="23" r="4" fill="#ffd698"/>',
  ],
};
let uid = 0;
export function appIcon(name) {
  const [top, bottom, shape] = Object.hasOwn(paint, name)
    ? paint[name]
    : [
        "#29c8ad",
        "#225caa",
        '<rect x="12" y="15" width="40" height="34" rx="7" stroke="white" stroke-width="3" fill="none"/><path d="M13 24H51M25 30L20 35L25 40M39 30L44 35L39 40M34 29L30 42" fill="none" stroke="white" stroke-width="3"/>',
      ];
  const id = "ic" + uid++;
  const t = document.createElement("template");
  t.innerHTML = `<svg class="appIcon" viewBox="0 0 64 64" aria-hidden="true"><defs><linearGradient id="${id}" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs><rect x="1" y="1" width="62" height="62" rx="16" fill="url(#${id})" stroke="#ffffffad" stroke-width="1.3"/>${shape}</svg>`;
  return t.content.firstElementChild;
}
export function wallpaper(theme) {
  const canvas = document.createElement("canvas");
  canvas.width = 1800;
  canvas.height = 1150;
  const c = canvas.getContext("2d");
  const palettes = [
    [
      "#151039",
      "#3f3c98",
      "#8275f1",
      "#d4ccff",
      "#ffe2d4",
      "#f8a2b5",
      "#a047ac",
      "#23185d",
    ],
    [
      "#042f40",
      "#0e5375",
      "#36a8c4",
      "#b0eedc",
      "#fff5d2",
      "#6dd8c0",
      "#087789",
      "#092950",
    ],
    [
      "#240e39",
      "#723670",
      "#da526c",
      "#ff946c",
      "#ffecba",
      "#ffdca8",
      "#a24e72",
      "#351343",
    ],
  ];
  const palette = palettes[theme] || palettes[0];
  const sky = c.createLinearGradient(0, 0, 1500, 1150);
  palette.forEach((col, i) => sky.addColorStop(i / 7, col));
  c.fillStyle = sky;
  c.fillRect(0, 0, 1800, 1150);
  for (const [x, y, r, rot, stretch, offset] of [
    [1800, 300, 840, -0.36, 0.77, 2],
    [490, 1090, 1150, -0.58, 0.57, 1],
    [1460, 1020, 870, -0.72, 0.77, 2],
    [20, 870, 790, -0.94, 0.57, 0],
    [1160, 1250, 1030, -0.53, 0.49, 1],
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(rot);
    c.scale(1, stretch);
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    const g = c.createRadialGradient(r * 0.4, -r * 0.17, 0, 0, 0, r);
    [0, 1, 2, 3, 4, 5, 6, 7].forEach((k, i) =>
      g.addColorStop(
        [0, 0.42, 0.68, 0.825, 0.94, 0.976, 0.994, 1][i],
        palette[(offset + k) % 8],
      ),
    );
    c.fillStyle = g;
    c.shadowColor = "#1b104999";
    c.shadowBlur = 68;
    c.fill();
    c.shadowBlur = 0;
    c.clip();
    const glint = c.createLinearGradient(-r, -r, r, r);
    ["#ffefe974", "#10084e55", "#fee9ff44", "#120a4070"].forEach((v, i) =>
      glint.addColorStop(i / 3, v),
    );
    c.fillStyle = glint;
    c.fillRect(-r, -r, 2 * r, 2 * r);
    c.restore();
  }
  return canvas.toDataURL("image/jpeg", 0.93);
}
