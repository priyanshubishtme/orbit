import { build } from "vite";
import { resolve } from "node:path";
await build({
  root: resolve("download"),
  publicDir: false,
  base: "./",
  build: { outDir: resolve("dist/download"), emptyOutDir: true }
});
