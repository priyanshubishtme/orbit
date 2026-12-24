import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
try {
  const p = await browser.newPage({
    viewport: { width: 1366, height: 768 },
    deviceScaleFactor: 0.75,
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(15000);
  await p.goto(process.env.URL || "http://localhost:4173");
  await p.locator(".clock").waitFor();
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await click("Search");
  await p.fill("aside input", "Settings");
  await p.press("aside input", "Enter");
  const sample = p.locator(".samples button");
  assert.equal(await sample.count(), 12);
  for (let i = 0; i < 12; i++) {
    const b = sample.nth(i);
    await b.click();
    assert.equal(await b.getAttribute("aria-pressed"), "true");
    assert.equal(
      await p.locator("body").getAttribute(i < 4 ? "class" : "data-wall"),
      await b.evaluate((e) => e.lastChild.textContent),
    );
  }
  await p.reload();
  await p.locator("body.Rose[data-wall=Ember]").waitFor();
  await p.locator(".shortcuts").getByText("Notes").click();
  await p.locator("#Notes [title=Close]").click();
  await p.locator(".today-focus").getByText("Start focus").click();
  await p.locator(".today-focus").getByText("End focus").waitFor();
  await p.locator(".shortcuts").getByText("Browser").click();
  assert.equal(await p.locator("#Browser").count(), 0);
  p.once("dialog", (d) => d.accept());
  await p.locator(".today-focus").getByText("End focus").click();
  await click("Add task");
  await p.locator("#Me form input:focus").waitFor();
  await p.locator("#Me [title=Close]").click();
  await click("Continue learning");
  await p.getByText("CodeCrafters · 12 projects").click();
  await p.locator(".project-grid").waitFor();
  await p.screenshot({ path: "cache/project-grid.png" });
  await p.setViewportSize({ width: 390, height: 830 });
  await p.locator("[data-course=kafka]").click();
  await p.locator(".cc").waitFor();
  await p.screenshot({ path: "cache/project-small.png" });
  await p.getByText("Project stages", { exact: true }).click();
  await p.getByText("Browse all projects").click();
  await p.locator("[data-course=tokenizer]").click();
  assert.equal(
    await p.getByLabel("CodeCrafters course").inputValue(),
    "tokenizer",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Appearance, launcher, shortcuts, focus and project gallery passed",
  );
} finally {
  await browser.close();
}
