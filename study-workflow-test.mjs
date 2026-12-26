import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
  cacheDir: "node_modules/.vite-study-workflow",
});
const browser = await chromium.launch({ channel: "msedge" });
try {
  await server.listen();
  const page = await browser.newPage({
    viewport: { width: 1366, height: 800 },
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("**/vm/server.json", (route) =>
    route.fulfill({ json: { available: true } }),
  );
  await page.routeWebSocket("**/linux", (socket) => socket.onMessage(() => {}));
  await page.addInitScript(() => {
    localStorage.vira ??= JSON.stringify({
      engine: "Server",
      ram: 1024,
      network: false,
    });
  });
  await page.goto(server.resolvedUrls.local[0]);
  await page.click('nav [title="Me"]');
  const me = page.locator("#Me");
  const tasks = me.locator(".my-task-card");
  const focus = me.locator(".my-focus-card");
  assert.ok(await tasks.isVisible());
  assert.ok(await focus.isVisible());
  assert.ok((await tasks.boundingBox()).y < (await focus.boundingBox()).y);
  await me.screenshot({ path: "cache/revamp-me.png" });
  await tasks.getByPlaceholder("Add a task").fill("Review Python loops");
  await tasks.getByRole("button", { name: "Add", exact: true }).click();
  await tasks.getByLabel("Complete Review Python loops").check();
  await page.reload();
  await page.click('nav [title="Me"]');
  assert.equal(
    await page.getByLabel("Complete Review Python loops").isChecked(),
    true,
  );
  await page.click('#Me [title="Close"]');
  await page.click('nav [title="Settings"]');
  await page.getByLabel("Internet access").selectOption("true");
  await page
    .getByText("Changes saved. Restart Linux below", { exact: false })
    .waitFor();
  await page.getByLabel("Internet access").selectOption("false");
  await page
    .getByText("Running Server · 1024 MiB · offline", { exact: true })
    .waitFor();
  await page.click('nav [title="Editor"]');
  await page
    .getByText("Linux is starting. You can write now", { exact: false })
    .waitFor();
  await page.getByLabel("Code", { exact: true }).fill("print('my draft')");
  await page.click('nav [title="Settings"]');
  await page
    .getByRole("button", { name: "Save and reboot", exact: true })
    .click();
  await page
    .getByText("Save the open Editor file before restarting Linux.")
    .waitFor();
  assert.equal(
    await page.getByLabel("Code", { exact: true }).inputValue(),
    "print('my draft')",
  );
  assert.deepEqual(errors, []);
  console.log(
    "Task completion persists, Focus is prominent and Linux settings explain pending changes",
  );
} finally {
  await browser.close();
  await server.close();
}
