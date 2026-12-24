import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
const p = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
p.setDefaultTimeout(95000);
try {
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    if (window === top && !localStorage.vira)
      localStorage.vira = JSON.stringify({
        engine: "Server",
        ram: 1024,
        network: true,
      });
  });
  const app = (name) => p.click("nav [title=" + name + "]");
  const close = (name) => p.click("#" + name + " [title=Close]");
  await p.goto(process.env.URL || "http://127.0.0.1:4180");
  await app("Store");
  await p.getByText("Linux online", { exact: true }).waitFor();
  console.log("Server online");
  await p.getByText("Linux packages", { exact: true }).first().click();
  const nano = p.locator("#Store .entry").filter({ hasText: "nano · " });
  await nano.getByText("Download").click();
  await nano.getByText("Run in XTerm").waitFor();
  console.log("Nano installed from Store");
  await close("Store");
  await app("Launcher");
  await p.fill("aside input", "nano");
  await p
    .locator("aside button")
    .filter({ hasText: /nano .*XTerm/ })
    .click();
  const canvas = p.locator("#Display canvas[data-rendered]");
  await canvas.waitFor().catch(async e => {
    console.error("Linux display", await p.locator("#Display").allInnerTexts(), errors);
    throw e;
  });
  await p.waitForTimeout(1700);
  const type = async (text) => {
    await p.getByLabel("Text for Linux").fill(text);
    await p.getByText("Type text", { exact: true }).click();
  };
  await type("Orbit on Alpine Linux");
  await p.getByText("Ctrl+O", { exact: true }).click();
  await type("nano-study.txt");
  await p.keyboard.press("Enter");
  await p.waitForSelector("#Display canvas[aria-busy=false]");
  await p.waitForTimeout(1800);
  await canvas.screenshot({ path: "cache/nano.png" });
  await app("Files");
  await p
    .locator("#Files")
    .getByText("nano-study.txt", { exact: true })
    .click();
  assert.equal(
    (await p.inputValue("#Editor textarea")).trim(),
    "Orbit on Alpine Linux",
  );
  await close("Editor");
  await close("Files");
  await close("Display");
  await app("Store");
  await nano.getByText("Uninstall").click();
  await nano.getByText("Download").waitFor();
  await app("Launcher");
  await p.fill("aside input", "nano");
  assert.equal(
    await p
      .locator("aside button")
      .filter({ hasText: /nano .*XTerm/ })
      .count(),
    0,
  );
  assert.deepEqual(errors, []);
  console.log(
    "Nano started from launcher, saved from XTerm, read in Editor and removed",
  );
} catch (e) {
  await p.screenshot({ path: "cache/nano-error.png" });
  throw e;
} finally {
  await browser.close();
}
