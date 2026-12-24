import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  const p = await b.newPage({ reducedMotion: "reduce" });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(10000);
  await p.route("https://example.org/**", (r) =>
    r.fulfill({ contentType: "text/html", body: "<p>Reading</p>" }),
  );
  await p.goto(process.env.URL || "http://localhost:4173/");
  const open = (name) => p.click("nav [title=" + name + "]");
  const close = (name) => p.click("#" + name + " [title=Close]");
  const navigate = async () => {
    const box = p.getByLabel("Website or search");
    await box.fill("https://example.org/course/private-page");
    await box.press("Enter");
    await p
      .frameLocator("#Browser iframe:visible")
      .getByText("Reading")
      .waitFor();
  };
  const data = () =>
    p.evaluate(() => JSON.parse(localStorage.vira).personal.days);
  const count = async () =>
    Object.values(await data())[0]?.siteSeconds?.["example.org"] || 0;
  await open("Browser");
  await navigate();
  await p.waitForFunction(() =>
    Object.values(JSON.parse(localStorage.vira).personal.days).some(
      (d) => d.siteSeconds?.["example.org"] >= 1,
    ),
  );
  await p.click('#Browser [title="New tab"]');
  const first = await count();
  await p.waitForTimeout(1500);
  assert.equal(await count(), first);
  await open("Me");
  await p.locator("#Me").getByText("example.org", { exact: true }).waitFor();
  assert.ok(!JSON.stringify(await data()).includes("private-page"));
  const study = p.locator("#Me .metrics strong").nth(1);
  assert.equal(await study.innerText(), "0s");
  await p.getByLabel("Count example.org as study").check();
  assert.notEqual(await study.innerText(), "0s");
  const before = await study.innerText();
  await p.getByLabel("Browser category", { exact: true }).selectOption("Study");
  await p.getByLabel("Count example.org as study").uncheck();
  const after = await study.innerText();
  await p.getByLabel("Count example.org as study").check();
  assert.equal(await study.innerText(), after);
  console.log(
    "Domain counted toward goal",
    before,
    "without double counting Browser time",
    after,
  );
  await p.getByText("Pause tracking", { exact: true }).click();
  await close("Me");
  await navigate();
  await p.waitForTimeout(1700);
  assert.equal(await count(), first);
  await open("Me");
  await p.getByText("Resume tracking", { exact: true }).click();
  p.once("dialog", (d) => d.accept());
  await p.getByText("Clear activity history", { exact: true }).click();
  assert.ok(!JSON.stringify(await data()).includes("example.org"));
  assert.deepEqual(errors, []);
  console.log(
    "Domain totals, background tab exclusion, tracking pause and history reset passed",
  );
} finally {
  await b.close();
}
