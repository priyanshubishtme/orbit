import { chromium } from "playwright-core";
import assert from "node:assert/strict";

const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
try {
  const page = await browser.newPage({
    viewport: { width: 1024, height: 640 },
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("Emulation.setCPUThrottlingRate", { rate: 4 });
  await cdp.send("Emulation.setHardwareConcurrencyOverride", {
    hardwareConcurrency: 2,
  });
  const errors = [],
    requests = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("request", (r) => requests.push(new URL(r.url()).pathname));
  await page.addInitScript(() => {
    localStorage.vira ??= JSON.stringify({
      engine: "Server",
      ram: 512,
      wall: "Dusk",
    });
  });
  const start = Date.now();
  await page.goto(process.env.URL);
  await page.waitForSelector(".today-focus");
  console.log("Desktop ready ms", Date.now() - start);
  const open = (name) => page.click('nav [title="' + name + '"]');
  await open("Notes");
  await page
    .getByText("Linux online", { exact: true })
    .waitFor({ timeout: 180000 });
  console.log("Guest ready ms", Date.now() - start);
  assert.equal(
    await page.locator("body").getAttribute("data-efficient"),
    "true",
  );
  await open("Terminal");
  await page.locator("#Terminal .xterm-helper-textarea").focus();
  await page.keyboard.type(
    "printf 'LAB_%s\\n' READY; grep MemTotal /proc/meminfo",
  );
  await page.keyboard.press("Enter");
  await page.waitForFunction(() =>
    document.querySelector(".xterm-rows").textContent.includes("LAB_READY"),
  );
  await open("Settings");
  await page.waitForFunction(() =>
    document.querySelector(".telemetry strong")?.textContent.includes("MiB"),
  );
  console.log("Guest usage", await page.locator(".telemetry").innerText());
  const timing = await page.evaluate(() => ({
    rendererHeapMiB: Math.round(performance.memory.usedJSHeapSize / 1048576),
    initialResourceKiB: Math.round(
      performance
        .getEntriesByType("resource")
        .reduce((s, r) => s + r.encodedBodySize, 0) / 1024,
    ),
    canvas: [
      document.querySelector("#sky").width,
      document.querySelector("#sky").height,
    ],
  }));
  console.log(timing);
  assert.deepEqual(errors, []);
  if (!process.env.BASELINE) assert.ok(!requests.includes("/vm/libv86.js"));
} finally {
  await browser.close();
}
