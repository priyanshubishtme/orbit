import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const browser = await chromium.launch({ channel: "msedge" });
try {
  for (const size of [44, 150]) {
    const page = await browser.newPage({ viewport: { width: size, height: size }, deviceScaleFactor: 1 });
    await page.setContent("<style>body{margin:0}svg{display:block;width:100%;height:100%}</style>" + readFileSync("public/orbit.svg", "utf8"));
    await page.screenshot({ path: join(process.argv[2], `Orbit${size}.png`), omitBackground: true });
    await page.close();
  }
} finally {
  await browser.close();
}
