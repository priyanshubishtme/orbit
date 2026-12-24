import { build } from "vite";
import { resolve } from "node:path";
import { readFile } from "node:fs/promises";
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
  build: { outDir: resolve("dist/download"), emptyOutDir: true },
});
