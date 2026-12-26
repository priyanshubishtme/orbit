import { build } from "vite";
import { resolve } from "node:path";
import { readFile, writeFile } from "node:fs/promises";
const snapshot = process.argv.includes("--release");
const plugins = [];
if (snapshot) {
  const { validateRelease, defaults } = await import("./releases.mjs");
  const row = validateRelease(
    JSON.parse(await readFile("cache/public-release.json", "utf8")),
  );
  plugins.push({
    name: "orbit-release",
    transformIndexHtml(html) {
      const folder =
        row.url === defaults.url ? "orbit-main" : "orbit-" + row.version;
      return html
        .replaceAll(defaults.url, row.url)
        .replace("orbit-main", folder)
        .replace(
          "Orbit for Windows <b>",
          "Orbit " + row.version + " for Windows <b>",
        );
    },
  });
}
await build({
  plugins,
  root: resolve("download"),
  publicDir: false,
  base: "./",
  build: { outDir: resolve("dist/download"), emptyOutDir: true, rollupOptions: { input: { index: resolve("download/index.html"), room: resolve("download/room.html") } } },
});

// Keep the original one-page URLs and fragments working. The same built assets
// power four focused entry points, so their preview and sizing controls behave
// exactly like the landing page and the release metadata stays in sync.
const destination = resolve("dist/download");
const html = await readFile(resolve(destination, "index.html"), "utf8");
const pages = {
  setup: ["Install Orbit", "#install, #sizing, #guide"],
  requirements: ["Orbit requirements", "#install"],
  preview: ["Try Orbit", ".hero"],
  developers: ["Build Orbit", "#architecture, #developers"],
};
for (const [name, [title, sections]] of Object.entries(pages)) {
  const rules = `body[data-page] main > * {display:none!important}
body[data-page] main > :is(${sections}) {display:grid!important}
body[data-page="setup"] #install > aside {display:none}
body[data-page="setup"] #guide {display:block!important}
body[data-page="requirements"] #install {display:block!important}
body[data-page="requirements"] #install > div {display:none}
body[data-page="requirements"] #requirements {max-width:850px;margin:auto}
body[data-page="preview"] .hero {grid-template-columns:1fr;max-width:1000px;margin:auto}
body[data-page="preview"] .intro {text-align:center;max-width:none;margin:auto}
body[data-page="preview"] .showcase {width:100%}
body[data-page="developers"] #architecture {display:block!important}
body[data-page] main {min-height:65vh}
body[data-page] nav a[aria-current="page"]{color:var(--violet);font-weight:700}`;
  const active = `<a href="./${name}.html${name === "preview" ? "#preview" : ""}"`;
  const page = html
    .replace("<body>", `<body data-page="${name}">`)
    .replace("</head>", `<style>${rules}</style></head>`)
    .replace("<title>Orbit for Windows · Download and developer guide</title>", `<title>${title} · Orbit</title>`)
    .replace(active, `${active} aria-current="page"`)
    .replace('<a class="brand" href="#top">', '<a class="brand" href="./index.html">')
    .replace(/href="#(features|guide|faq|sizing|install|requirements|first|linux|nora|backup|media|developers|feedback)"/g, (_, id) => {
      if (["features", "faq", "feedback"].includes(id)) return `href="./index.html#${id}"`;
      const path = id === "requirements" ? "requirements" :
        ["developers", "feedback"].includes(id) ? "developers" : "setup";
      return `href="./${path}.html#${id}"`;
    });
  await writeFile(resolve(destination, `${name}.html`), page);
}

// The homepage is a short introduction. Long-form sections remain on their
// dedicated pages, with old homepage fragment links redirected by site.js.
let home = html;
for (const id of ["sizing", "install", "guide", "architecture", "developers"]) {
  const pattern = new RegExp(`<section\\b[^>]*\\bid="${id}"[^>]*>[\\s\\S]*?<\\/section>`, "i");
  if (!pattern.test(home)) throw Error(`Missing homepage section: ${id}`);
  home = home.replace(pattern, "");
}
await writeFile(resolve(destination, "index.html"), home);
