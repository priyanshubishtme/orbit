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
  const errors = [];
  p.on("pageerror", (error) => errors.push(error.message));
  p.setDefaultTimeout(12000);
  await p.addInitScript(() => {
    if (window === top && !localStorage.vira)
      localStorage.vira = JSON.stringify({
        engine: "Server",
        ram: 2048,
        network: false,
        apps: ["Board"],
        data: { Board: [{ text: "Earlier task", done: false }] },
      });
  });
  const app = (name) => p.click("nav [title=" + name + "]");
  const close = (name) => p.click("#" + name + " [title=Close]");
  const q = p.getByLabel("Question", { exact: true });
  const run = async (text, result) => {
    await q.fill(text);
    await q.press("Enter");
    if (result)
      await p
        .locator("#Assistant .action-result")
        .filter({ hasText: result })
        .waitFor();
  };
  await p.goto(process.env.URL || "http://127.0.0.1:4180");
  await app("Assistant");
  await run("Add task Practice pipes", "Added");
  await run("my tasks", "1. Practice pipes");
  await run("open Board");
  await p.getByText(/Bring previous board/).click();
  await p.locator("#Board input").first().fill("Read about memory");
  await p.locator("#Board input").first().press("Enter");
  await close("Board");
  await run("complete task 1", "Completed");
  await run("my tasks", "✓ Practice pipes");
  await run("Daily brief", "Up next · Earlier task");
  await run("next lesson");
  await close("Academy");
  await run("note Read the Linux manual");
  assert.equal(await p.inputValue("#Notes textarea"), "Read the Linux manual");
  await close("Notes");
  await run("open browser");
  await close("Browser");
  await run("play https://youtu.be/sWbUDq4S6Y8?t=92");
  await p.locator("#Player iframe[src*='start=92']").waitFor();
  await p.getByText("Video note", { exact: true }).click();
  assert.match(await p.inputValue("#Notes textarea"), /t=92s/);
  await close("Notes");
  await close("Player");
  await run("day 42");
  await close("Academy");
  await run("focus 200 min", "180 minutes");
  await p
    .getByText("Linux online", { exact: true })
    .waitFor({ timeout: 150000 });
  await run("check RAM", "MiB available");
  const response = await p.innerText("#Assistant .action-result");
  assert.match(response, /2048 MiB assigned/);
  assert.ok(+response.match(/(\d+) MiB usable/)[1] > 1700);
  console.log(response);
  await p.screenshot({ path: "cache/assistant-actions.png" });
  await run("open settings");
  await p.locator("#Settings .ram-report button").click();
  await p
    .getByText(/MiB available/)
    .and(p.locator(".ram-report span"))
    .waitFor();
  await close("Settings");
  await run("focus 10 min");
  await p.locator("#Assistant").waitFor({ state: "hidden" });
  await p.reload();
  await app("Board");
  await p.locator("#Board s").waitFor();
  assert.equal(await p.locator("#Board .entry").count(), 3);
  assert.deepEqual(errors, []);
  console.log(
    "Assistant actions, shared tasks, previous board import, focus and persistence passed",
  );
} finally {
  await browser.close();
}
