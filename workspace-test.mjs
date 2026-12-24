import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(10000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.URL || "http://localhost:4173/");
  const app = (name) => p.click("nav [title=" + name + "]");
  const close = (name) => p.click("#" + name + " [title=Close]");
  const click = (name, label) =>
    p
      .locator("#" + name)
      .getByRole("button", { name: label, exact: true })
      .click();
  const check = async (name) => {
    const a = await p.locator("#" + name).boundingBox();
    const b = await p.locator("#Notes").boundingBox();
    assert.ok(a.x + a.width < b.x);
    assert.ok(a.height === b.height);
  };
  await app("Store");
  const cards = p.locator("#Store .shop-grid .entry");
  assert.equal(await cards.count(), 9);
  await p.screenshot({ path: "cache/shop.png" });
  const board = cards.filter({ hasText: "Board" });
  await board.getByText("Install", { exact: true }).click();
  await click("Store", "Installed");
  assert.equal(await cards.count(), 1);
  await board.getByText("Open", { exact: true }).click();
  await p.fill("#Board form input", "Finish day 1");
  await p.press("#Board form input", "Enter");
  await p.getByText("Finish day 1", { exact: true }).waitFor();
  await close("Board");
  await board.getByText("Remove", { exact: true }).click();
  assert.equal(await cards.count(), 0);
  await click("Store", "Desktop apps");
  assert.equal(await cards.count(), 9);
  await click("Store", "Linux packages");
  await p.waitForFunction(
    () => document.querySelector("#Store .panel").scrollTop > 40,
  );
  await close("Store");
  await app("Launcher");
  await p.fill("aside input", "youtube");
  await p.press("aside input", "Enter");
  await click("Player", "Split with Notes");
  await check("Player");
  await click("Notes", "New note");
  await p.fill("#Notes textarea", "Study notes");
  await p.screenshot({ path: "cache/split.png" });
  await close("Player");
  await app("Academy");
  await click("Academy", "Split with Notes");
  await check("Academy");
  assert.equal(await p.inputValue("#Notes textarea"), "Study notes");
  await p.click('#Notes [title="Snap right"]');
  assert.equal(await p.locator("#Notes").getAttribute("data-snap"), null);
  await close("Notes");
  await close("Academy");
  await p.setViewportSize({ width: 390, height: 800 });
  await app("Store");
  await p.screenshot({ path: "cache/shop-small.png" });
  assert.ok(
    await p
      .locator("#Store .panel")
      .evaluate((s) => s.scrollWidth <= s.clientWidth + 1),
  );
  assert.equal(await p.locator(".snap-button:visible").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Store filters, install/remove, shared tasks, launcher aliases, study split and narrow layout passed",
  );
} finally {
  await browser.close();
}
