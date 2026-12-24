import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
const page = await browser.newPage({
  viewport: { width: 1440, height: 900 },
  reducedMotion: "reduce",
});
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.setDefaultTimeout(6500);
try {
  // Exercise desktop-only tools without taking the server guest lease.
  await page.routeWebSocket("**/linux", () => {});
  await page.goto(process.env.URL || "http://127.0.0.1:4180");
  const app = (n) => page.click("nav [title=" + n + "]");
  const close = (n) => page.click("#" + n + " [title=Close]");
  const click = (root, name) =>
    page.locator(root).getByRole("button", { name, exact: true }).click();
  const capture = (name) =>
    page.screenshot({ path: "cache/new-" + name + ".png" });
  await click("header", "Tour");
  await capture("tour");
  for (let i = 0; i < 5; i++) await click(".tour", "Next");
  await click(".tour", "Finish");
  await app("Me");
  await capture("me");
  await click("#Me", "Trends");
  await page.locator(".week button").first().click();
  await click("#Me", "Today");
  await click("#Me", "About me");
  await page.getByLabel("What should I call you?").waitFor();
  await close("Me");
  await app("Store");
  for (const name of ["DataLab", "Flashcards", "Documents"]) {
    await page
      .locator("#Store .shop-grid .entry")
      .filter({ hasText: name })
      .getByText("Install", { exact: true })
      .click();
  }
  await app("Documents");
  await click("#Documents", "Lab report");
  const field = page.getByLabel("Document text");
  await field.fill("Experiment results");
  await field.press("Control+a");
  await click("#Documents", "Bold");
  await page
    .locator("#Documents .sheet b, #Documents .sheet strong")
    .first()
    .waitFor();
  const downloaded = page.waitForEvent("download");
  await click("#Documents", "Export HTML");
  assert.equal((await downloaded).suggestedFilename(), "Lab report.html");
  await close("Documents");
  await app("Documents");
  await field.waitFor();
  assert.equal((await field.innerText()).trim(), "Experiment results");
  await close("Documents");
  await app("DataLab");
  await page.locator(".lab-stats").waitFor();
  await page.fill(
    "#DataLab textarea",
    'name,score\n"a,b",15\nc,20\nd,25\nz,none',
  );
  await click("#DataLab", "Analyze");
  assert.equal(
    await page.locator(".lab-stats strong").first().innerText(),
    "20",
  );
  await capture("lab");
  await close("DataLab");
  await app("Flashcards");
  await page.getByLabel("Question", { exact: true }).fill("2+2?");
  await page.getByLabel("Answer", { exact: true }).fill("4");
  await click("#Flashcards", "Add card");
  await click("#Flashcards", "Reveal answer");
  await click("#Flashcards", "Got it · 1 day");
  await close("Flashcards");
  await app("Flashcards");
  await page.getByText("Caught up").waitFor();
  await close("Flashcards");
  await close("Store");
  await app("Notes");
  await click("#Notes", "New note");
  await page.getByLabel("Note title").fill("Statistics");
  await page.fill(
    "#Notes textarea",
    "## Median\nMiddle value\n<img src=x onerror=alert(1)>",
  );
  await click("#Notes", "Preview");
  await page.locator(".note-preview h2").waitFor();
  assert.equal(await page.locator(".note-preview img").count(), 0);
  await click("#Notes", "Write");
  await click("#Notes", "Pin");
  await capture("notes");
  await close("Notes");
  await app("Editor");
  await page.fill("#Editor input", "hello.py");
  await page.fill(
    "#Editor textarea",
    "def square(x):\n    return x*x\n\nprint(square(7))",
  );
  assert.equal(await page.locator(".tok3").count(), 2);
  await capture("editor");
  await click("#Editor", "Wrap lines");
  await page.waitForSelector(".plain-code");
  assert.deepEqual(errors, []);
  console.log(
    "Walkthrough, Documents, DataLab, Flashcards, Markdown safety and editor passed",
  );
} finally {
  await browser.close();
}
