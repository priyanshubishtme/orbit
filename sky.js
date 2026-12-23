// Layered ridges sampled at screen resolution.
export function sky(
  style,
  c = document.querySelector("#sky"),
  width = innerWidth,
  height = innerHeight,
) {
  const w = (c.width = width),
    h = (c.height = height),
    g = c.getContext("2d");
  const colors =
    style === "Aurora"
      ? [
          "#071934",
          "#126b78",
          "#87ffbf",
          "#418894",
          "#296076",
          "#173855",
          "#112840",
          "#07142b",
        ]
      : style === "Sunrise"
        ? [
            "#908bdb",
            "#ffb8ac",
            "#ffe9b4",
            "#d99b83",
            "#b76f74",
            "#8b566a",
            "#583960",
            "#2d2948",
          ]
        : style === "Dusk"
          ? [
              "#3b3858",
              "#f19978",
              "#ffd3a1",
              "#b26971",
              "#814c66",
              "#4d3852",
              "#28283e",
              "#151c32",
            ]
          : [
              "#477e8e",
              "#b1d8cb",
              "#ffe2b6",
              "#87b3ac",
              "#578d90",
              "#326675",
              "#164555",
              "#0c2939",
            ];
  const grad = g.createLinearGradient(0, 0, 0, h * 0.77);
  colors.slice(0, 3).forEach((v, i) => grad.addColorStop(i / 2, v));
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h);
  g.fillStyle = "#fff3ce";
  g.beginPath();
  g.arc(0.77 * w, 0.24 * h, h * 0.083, 0, Math.PI * 2);
  g.fill();
  let seed = 794;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 5; i++) {
    g.fillStyle = colors[i + 3];
    g.beginPath();
    g.moveTo(0, h);
    let drift = 0;
    for (let x = 0; x <= w; x++) {
      drift = drift * 0.983 + rnd() * 2 - 1;
      const t = x / w,
        y =
          h *
            (0.39 +
              0.102 * i +
              0.095 * Math.sin(t * 6 + i * 1.7) +
              0.038 * Math.sin(t * 15 + i * 3) +
              0.017 * Math.cos(t * 30 + i)) +
          drift;
      g.lineTo(x, y);
      if (i >= 3 && rnd() < 0.28) {
        const a = rnd() * h * (i === 4 ? 0.063 : 0.028);
        g.lineTo(x - a * 0.14, y);
        g.lineTo(x, y - a);
        g.lineTo(x + a * 0.14, y);
      }
    }
    g.lineTo(w, h);
    g.fill();
  }
  const img = g.getImageData(0, 0, w, h);
  for (let i = 0; i < img.data.length; i += 4) {
    const d = rnd() * 11 - 5;
    for (let j = 0; j < 3; j++) img.data[i + j] += d;
  }
  g.putImageData(img, 0, 0);
}
