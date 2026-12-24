import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  const p = await b.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(115000);
  await p.addInitScript(
    () =>
      window === top &&
      (localStorage.vira = JSON.stringify({
        engine: "Server",
        network: true,
        ram: 1536,
      })),
  );
  await p.goto(process.env.URL || "http://127.0.0.1:4180");
  const app = (name) => p.click("nav [title=" + name + "]");
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  await app("Settings");
  await p.getByText(/Model installed/).waitFor();
  const select = p.locator("#Settings select");
  await select.nth(0).selectOption("Tide");
  await select.nth(1).selectOption("Aurora");
  assert.equal(await p.locator("body").getAttribute("class"), "Tide");
  await p.screenshot({ path: "cache/preferences.png" });
  await click("Linux Update");
  await p.getByText("Linux online", { exact: true }).waitFor();
  await click("Check for updates");
  const log = p.locator(".update-log");
  await p.waitForFunction(
    () => !document.querySelector(".update-log").innerText.includes("Checking"),
  );
  console.log(await log.innerText());
  assert.match(await log.innerText(), /Check complete/);
  p.once("dialog", (d) => d.accept());
  await click("Install updates");
  await p.waitForFunction(
    () =>
      !document
        .querySelector(".update-log")
        .innerText.includes("Installing updates"),
  );
  console.log(await log.innerText());
  assert.match(await log.innerText(), /Update complete/);
  await app("Display");
  await p.getByLabel("Alpine package").fill("xeyes");
  await p
    .locator("#Display")
    .getByRole("button", { name: "Search", exact: true })
    .click();
  await p
    .locator("#Display .entry")
    .filter({ hasText: /^xeyes-/ })
    .first()
    .getByText("Install", { exact: true })
    .click();
  await click("Open in X11");
  await p.locator("#Display canvas[data-rendered]").waitFor();
  await p.click("#Display [title=Close]");
  await app("Display");
  await click("Uninstall");
  await p
    .locator("#Display .entry")
    .filter({ hasText: "xeyes" })
    .waitFor({ state: "detached" });
  console.log("Xeyes searched, installed, rendered and removed");
  await app("Editor");
  await p.click("#Editor summary");
  await click("Starter page");
  await p.getByLabel("Preview width").selectOption("375px");
  const frame = p.frameLocator("#Editor iframe");
  await frame.getByText("Field notes", { exact: true }).waitFor();
  const answers = ["Field notes", "Study diary", "2"];
  p.on("dialog", (d) => d.accept(answers.shift()));
  await click("Replace all");
  await frame.getByText("Study diary", { exact: true }).waitFor();
  await click("Go to line");
  await click("Wrap lines");
  assert.deepEqual(errors, []);
  console.log("Themes, model, updates and responsive editor passed");
} finally {
  await b.close();
}
