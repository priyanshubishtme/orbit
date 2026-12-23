import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5792, strictPort: true, hmr: false },
  cacheDir: "node_modules/.vite-linux-apps-test",
});
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
try {
  await server.listen();
  const page = await browser.newPage();
  await page.route("**/harness", (route) =>
    route.fulfill({
      contentType: "text/html",
      body: "<html><body></body></html>",
    }),
  );
  await page.route("**/machine.js*", (route) =>
    route.fulfill({
      contentType: "text/javascript",
      body: 'export let online = true; export async function request(a,d) { window.calls.push([a,d]); if (a === "package") return window.packageResult; if (a === "commands") { if (window.failLookup) throw new Error("lookup timed out"); return [d]; } return []; }',
    }),
  );
  await page.goto(server.resolvedUrls.local[0] + "harness");
  await page.evaluate(async () => {
    const { linuxApps } = await import("/linux-apps.js");
    window.calls = [];
    window.notices = [];
    window.packageResult = [0, ""];
    window.failLookup = true;
    window.state = { packages: [] };
    const panel = document.createElement("div");
    panel.id = "store";
    document.body.append(panel);
    const el = (p, tag, value, cls) => {
      const node = document.createElement(tag);
      if (value != null) node.textContent = value;
      if (cls) node.className = cls;
      p.append(node);
      return node;
    };
    const btn = (p, label, fn, icon, cls) => {
      const b = el(p, "button", label, cls);
      b.onclick = async () => {
        try {
          await fn();
        } catch (e) {
          window.notices.push(e.message);
        }
      };
      return b;
    };
    const windows = new Map([["Store", { panel }]]);
    linuxApps({
      el,
      btn,
      windows,
      launch: () => {},
      live: { engine: "Server", network: true },
      state: window.state,
      persist: () => {},
      notice: (msg) => window.notices.push(msg),
    }).store(panel);
  });
  const input = page.getByLabel("Alpine package");
  await input.fill("exampleapp");
  await page.getByRole("button", { name: "Install by name" }).click();
  await page
    .getByText("Installed, but command discovery failed: lookup timed out")
    .waitFor();
  const row = page.locator(".entry").filter({ hasText: "exampleapp" });
  assert.equal(await row.getByRole("button", { name: "Uninstall" }).count(), 1);
  assert.deepEqual(await page.evaluate(() => window.state.packages), [
    "exampleapp",
  ]);
  assert.deepEqual(await page.evaluate(() => window.calls), [
    ["package", ["add", "exampleapp"]],
    ["commands", "exampleapp"],
  ]);
  assert.deepEqual(await page.evaluate(() => window.notices), [
    "exampleapp installed, but its commands could not be listed.",
  ]);
  await row.getByText("Commands unavailable", { exact: true }).waitFor();
  await row.getByRole("button", { name: "Retry command discovery" }).click();
  await page.waitForFunction(() => window.calls.length === 3);
  await row.getByRole("button", { name: "Retry command discovery" }).waitFor();
  assert.equal(
    await row
      .getByText("Installed, but command discovery failed: lookup timed out")
      .count(),
    1,
  );
  await page.evaluate(() => {
    window.failLookup = false;
  });
  await row.getByRole("button", { name: "Retry command discovery" }).click();
  await page.getByLabel("exampleapp command").waitFor();
  assert.equal(
    await row.getByRole("button", { name: "Retry command discovery" }).count(),
    0,
  );
  assert.deepEqual((await page.evaluate(() => window.calls)).at(-1), [
    "commands",
    "exampleapp",
  ]);
  await page.evaluate(() => {
    window.packageResult = [1, "uninstall failed"];
  });
  await row.getByRole("button", { name: "Uninstall" }).click();
  await row.getByText("uninstall failed", { exact: true }).waitFor();
  assert.equal(
    await row.getByRole("button", { name: "Retry command discovery" }).count(),
    0,
  );
  await page.getByLabel("exampleapp command").waitFor();
  await page.evaluate(() => {
    window.packageResult = [0, ""];
    window.notices = [];
  });
  await row.getByRole("button", { name: "Uninstall" }).click();
  await page.waitForFunction(() => window.state.packages.length === 0);
  assert.deepEqual((await page.evaluate(() => window.calls)).at(-1), [
    "package",
    ["del", "exampleapp"],
  ]);
  await page.evaluate(() => {
    window.packageResult = [1, "apk failure"];
    window.notices = [];
  });
  await input.fill("brokenapp");
  await page.getByRole("button", { name: "Install by name" }).click();
  await page.getByText("apk failure", { exact: true }).waitFor();
  assert.deepEqual(await page.evaluate(() => window.state.packages), []);
  assert.equal(
    await page
      .locator(".entry")
      .filter({ hasText: "brokenapp" })
      .getByRole("button", { name: "Uninstall" })
      .count(),
    0,
  );
  assert.deepEqual(await page.evaluate(() => window.notices), [
    "Alpine could not complete the request for brokenapp",
  ]);
  await page.evaluate(() => {
    window.packageResult = [0, ""];
    window.failLookup = false;
  });
  await input.fill("goodapp");
  await page.getByRole("button", { name: "Install by name" }).click();
  await page.getByLabel("goodapp command").waitFor();
  assert.deepEqual(await page.evaluate(() => window.state.packages), [
    "goodapp",
  ]);
  console.log("Linux package status UI passed");
} finally {
  await browser.close();
  await server.close();
}
