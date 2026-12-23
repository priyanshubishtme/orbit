import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
  optimizeDeps: { entries: ["index.html"] },
  cacheDir: "node_modules/.vite-terminal-test",
});
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
let allowBoot = () => {};
try {
  await server.listen();
  const page = await browser.newPage();
  const gate = new Promise((resolve) => {
    allowBoot = resolve;
  });
  await page.route("**/vm/v86.wasm", async (route) => {
    await gate;
    await route.continue();
  });
  await page.goto(server.resolvedUrls.local[0], {
    waitUntil: "domcontentloaded",
  });
  try {
    await page.click('nav [title="Terminal"]');
    await page.locator(".terminalNotice").waitFor({ state: "visible" });
    assert.match(
      await page.locator(".terminalNotice").innerText(),
      /terminal input is unavailable/,
    );
  } finally {
    allowBoot();
  }
  await page
    .getByText("Linux online", { exact: true })
    .waitFor({ timeout: 90000 });
  assert.equal(await page.locator(".terminalNotice").isVisible(), false);
  await page.locator(".xterm-helper-textarea").focus();
  await page.keyboard.type("printf 'term_%s\\n' ok");
  await page.keyboard.press("Enter");
  await page.waitForFunction(
    () =>
      document.querySelector(".xterm-rows")?.textContent.includes("term_ok"),
    null,
    { timeout: 10000 },
  );
  console.log("Terminal boot notice and input passed");
} finally {
  allowBoot();
  await browser.close();
  await server.close();
}
