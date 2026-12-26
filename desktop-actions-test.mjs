import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
  cacheDir: "node_modules/.vite-desktop-actions",
});
const browser = await chromium.launch({ channel: "msedge" });
try {
  await server.listen();
  const page = await browser.newPage({
    viewport: { width: 1100, height: 760 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    localStorage.vira ??= JSON.stringify({
      engine: "Server",
      ram: 1024,
      network: false,
    });
  });
  await page.route("**/vm/server.json", (r) =>
    r.fulfill({ json: { available: true } }),
  );
  await page.route("**/assistant", (r) =>
    r.fulfill({ json: { available: true, jobs: [], pending: 0 } }),
  );
  await page.routeWebSocket("**/linux", (socket) => socket.onMessage(() => {}));
  await page.route("**/catalog?*", (r) =>
    r.fulfill({
      json: {
        total: 2,
        count: 2,
        rows: [
          ["xeyes", "X11 eyes", "1", 1024, "main"],
          ["unverified", "Other app", "1", 2048, "main"],
        ],
      },
    }),
  );
  await page.goto(server.resolvedUrls.local[0]);
  const menu = page.getByRole("menu", { name: "Actions" });
  await page
    .locator('nav button[data-name="Notes"]')
    .click({ button: "right" });
  await menu.getByRole("menuitem", { name: "Open Notes" }).click();
  await page.locator("#Notes").waitFor();
  await page
    .locator("#Notes .bar")
    .click({ button: "right", position: { x: 100, y: 15 } });
  await menu.getByRole("menuitem", { name: "Minimize" }).click();
  assert.equal(await page.locator("#Notes").isHidden(), true);
  await page
    .locator('.shortcuts button[data-app="Notes"]')
    .click({ button: "right" });
  await menu.getByRole("menuitem", { name: "Open Notes" }).click();
  assert.equal(await page.locator("#Notes").isVisible(), true);
  await page
    .locator('nav button[data-name="Launcher"]')
    .click({ button: "right" });
  await page.keyboard.press("Escape");
  assert.equal(await menu.isHidden(), true);
  await page.click('nav [title="Store"]');
  await page
    .getByRole("button", { name: "Linux packages", exact: true })
    .click();
  await page.getByLabel("Alpine package").fill("x");
  await page
    .getByRole("button", { name: "Search", exact: true })
    .last()
    .click();
  await page.getByLabel(/Tested in Orbit\. Graphical app/).waitFor();
  await page.getByLabel(/Compatibility unverified/).waitFor();
  await page.getByText("What can run here?").click();
  await page.getByText(/Windows .exe files/).waitFor();
  await page.screenshot({ path: "cache/desktop-actions.png" });
  await page.click('nav [title="Assistant"]');
  await page.locator("#Assistant .nori-welcome img").waitFor();
  assert.ok(
    await page
      .locator("#Assistant .nori-welcome img")
      .evaluate((img) => img.complete && img.naturalWidth > 0),
  );
  await page
    .locator("#Assistant")
    .screenshot({ path: "cache/nora-refreshed.png" });
  assert.deepEqual(errors, []);
  console.log(
    "Right-click app and window actions, keyboard dismissal and compatibility labels passed",
  );
} finally {
  await browser.close();
  await server.close();
}
