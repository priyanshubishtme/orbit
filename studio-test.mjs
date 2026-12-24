import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import { science } from "./science.js";
import { webProjects } from "./web-projects.js";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
const page = await browser.newPage({
  viewport: { width: 1400, height: 850 },
  reducedMotion: "reduce",
});
page.setDefaultTimeout(30000);
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
const click = (root, name) =>
  page.locator(root).getByRole("button", { name, exact: true }).click();
const close = (id) => page.click("#" + id + " [title=Close]");
const app = (id) => page.click('nav [title="' + id + '"]');
try {
  await page.addInitScript(() => {
    if (window !== top || localStorage.vira) return;
    const now = new Date();
    const day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join(
      "-",
    );
    localStorage.vira = JSON.stringify({
      engine: "Server",
      ram: 512,
      personal: {
        tracking: true,
        until: 0,
        days: {
          [day]: {
            usage: { Browser: 90, Academy: 2000 },
            sites: { "example.org": 1 },
            siteSeconds: { "example.org": 90 },
            browserTime: { "example.org": 90 },
            focus: 110,
          },
        },
      },
    });
  });
  await page.goto(process.env.URL || "http://127.0.0.1:4180/");
  await app("Me");
  const cap = page.getByLabel("example.org daily minutes");
  await cap.fill("1");
  await cap.press("Tab");
  await close("Me");
  await app("Browser");
  await page.getByLabel("Website or search").fill("https://example.org");
  await page.getByLabel("Website or search").press("Enter");
  await page
    .getByText("Daily site limit reached for example.org")
    .first()
    .waitFor();
  assert.equal(await page.locator("#Browser iframe").count(), 0);
  assert.equal(await page.locator("#Browser").count(), 1);
  await close("Browser");
  await app("Me");
  await click("#Me", "About me");
  await page.getByLabel("What should I call you?").fill("Alex");
  await page
    .getByLabel("What do you want to achieve?")
    .fill("Understand forecasting");
  await click("#Me", "Continue");
  await page.getByText("Data science", { exact: true }).click();
  await click("#Me", "Continue");
  await click("#Me", "Save my plan");
  await page.screenshot({ path: "cache/goal.png" });
  await click("#Me", "Data science labs · 0/12");
  await page
    .getByText("Linux online", { exact: true })
    .waitFor({ timeout: 130000 });
  await page.screenshot({ path: "cache/science.png" });
  async function check(lab) {
    await click("#Academy", "Edit " + lab.filename);
    await page.locator("#Editor textarea").fill(lab.solution);
    await click("#Editor", "Save");
    await page.getByText("Saved ~/" + lab.filename, { exact: true }).waitFor();
    await close("Editor");
    await click("#Academy", "Check in Linux");
    await page
      .locator(".studio-page output")
      .filter({ hasText: "Passed · " + lab.title })
      .waitFor({ timeout: 65000 });
  }
  await check(science[0]);
  await click("#Academy .side", "Project paths");
  await page.screenshot({ path: "cache/paths.png" });
  await click("#Academy", "Start Web development");
  assert.equal(await page.locator(".studio-checks label").count(), 10);
  await page.locator(".studio-checks input").first().check();
  await check(webProjects[0]);
  assert.equal(
    await page.locator(".studio-checks input").first().isChecked(),
    true,
  );
  assert.deepEqual(
    await page.evaluate(() => JSON.parse(localStorage.vira).labPasses),
    ["science_1.py", "reading.html"],
  );
  assert.deepEqual(errors, []);
  console.log(
    "Site limit, goal, science and web checks in 512 MiB, and web checklist passed",
  );
} catch (error) {
  await page.screenshot({ path: "cache/studio-error.png" });
  console.error(errors);
  throw error;
} finally {
  await browser.close();
}
