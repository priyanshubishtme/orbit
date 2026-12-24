import { chromium } from "playwright-core";
import { readFileSync, writeFileSync } from "node:fs";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  const p = await b.newPage({ viewport: { width: 256, height: 256 } });
  await p.setContent(
    "<style>body{margin:0}svg{display:block;width:100%}</style>" +
      readFileSync("public/orbit.svg", "utf8"),
  );
  const png = await p.screenshot({ omitBackground: true });
  const header = Buffer.alloc(22);
  header[2] = header[4] = header[10] = 1;
  header[12] = 32;
  header.writeUInt32LE(png.length, 14);
  header.writeUInt32LE(22, 18);
  writeFileSync("cache/desktop/Orbit.ico", Buffer.concat([header, png]));
} finally {
  await b.close();
}
