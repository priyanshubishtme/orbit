import { chromium } from "playwright-core";
import { preview } from "vite";
import assert from "node:assert/strict";
const server = await preview({ preview: { port: 0, host: "127.0.0.1" } });
const browser = await chromium.launch({ channel: "msedge" });
try {
  const p = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  p.setDefaultTimeout(14000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.route("**/vm/server.json", (r) =>
    r.fulfill({ json: { available: true } }),
  );
  await p.routeWebSocket("**/linux", (socket) => socket.onMessage(() => {}));
  await p.route("**/assistant", (r) =>
    r.fulfill({ json: { jobs: [], available: true } }),
  );
  await p.addInitScript(() => {
    localStorage.vira ??= JSON.stringify({ engine: "Server", ram: 512 });
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForSelector(".today-focus");
  assert.equal(await p.locator("body").getAttribute("data-efficient"), "true");
  const app = (name) => p.click('nav [title="' + name + '"]');
  await p.getByLabel("Open Orbit overview").click();
  const menu = p.getByRole("dialog", { name: "Orbit overview" });
  await menu.getByText("Server · 512 MiB").waitFor();
  await menu.getByText("Reduce effects").click();
  assert.equal(await p.locator("body").getAttribute("data-efficient"), "false");
  await menu.getByText("Reduce effects").click();
  await p.screenshot({ path: "cache/overview.png" });
  for (const width of [320, 390, 768, 1366]) {
    await p.setViewportSize({ width, height: 768 });
    if(width===320) await p.screenshot({path:"cache/overview-narrow.png"});
    assert.ok(
      await menu.evaluate((n) => n.scrollWidth <= n.clientWidth + 1),
      "Overview width " + width,
    );
  }
  await menu.getByText("Watch & write").click();
  await p.waitForSelector("#Player[data-snap]");
  await p.waitForSelector("#Notes[data-snap]");
  await p.click("#Notes [title=Close]");
  await p.click("#Player [title=Close]");
  await app("Settings");
  await p.getByLabel("Reduce effects and Linux refresh rate").uncheck();
  await p.click("#Settings [title=Close]");
  await app("Assistant");
  await p.getByText("Generate locally", { exact: true }).waitFor();
  await p.locator("#Assistant").screenshot({ path: "cache/nora-current.png" });
  await p.click("#Assistant [title=Close]");
  await app("Me");
  await p.fill("#Me form input", "Build the Python parser");
  await p
    .locator("#Me")
    .getByRole("button", { name: "Add", exact: true })
    .click();
  await p.click("#Me [title=Close]");
  await p.getByLabel("Set focus to 50 minutes").click();
  await p.screenshot({ path: "cache/orbit-updated.png" });
  await p.locator(".today-focus").getByText("Start focus").click();
  await p.getByText("Mark done", { exact: true }).waitFor();
  await p.getByLabel("Open Orbit overview").click();
  assert.equal(await menu.getByText("Read & write").count(), 0);
  assert.equal(await menu.getByText("Share feedback").count(), 0);
  await p.keyboard.press("Escape");
  await p.reload();
  await p.waitForSelector(".focus-face");
  assert.equal(await p.locator("body").getAttribute("data-efficient"), "false");
  assert.match(await p.innerText(".focus-face"), /49:|50:/);
  await p.screenshot({ path: "cache/Orbit-focus.png" });
  await p.setViewportSize({ width: 390, height: 820 });
  await p.screenshot({ path: "cache/Orbit-focus-mobile.png" });
  for (const width of [320, 390, 720, 840, 1210]) {
    await p.setViewportSize({ width, height: 800 });
    assert.ok(
      await p
        .locator(".desktop")
        .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      "Focus overflow at " + width,
    );
  }
  await p.setViewportSize({ width: 390, height: 820 });
  await app("Browser");
  assert.equal(await p.locator("#Browser").count(), 0);
  await p.locator(".focus-links").getByText("Mark done").click();
  assert.equal(
    await p.evaluate(
      () =>
        Object.values(JSON.parse(localStorage.vira).personal.tasks).flat()[0]
          .done,
    ),
    true,
  );
  await p.locator(".focus-links").getByText("Notes").click();
  await p.click("#Notes [title=Close]");
  p.once("dialog", (d) => d.accept());
  await p.locator(".today-focus").getByText("End focus").click();
  await app("Browser");
  await p.waitForSelector("#Browser");
  assert.deepEqual(errors, []);
  console.log(
    "Low-power defaults, opt-out, focus reload, time preset, restrictions, tasks, Notes, mobile and browser return passed",
  );
} finally {
  await browser.close();
  await server.close();
}
