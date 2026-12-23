import { chromium } from "playwright-core";
import { createServer } from "vite";
import assert from "node:assert/strict";
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
  cacheDir: "node_modules/.vite-recovery",
});
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  await server.listen();
  const url = server.resolvedUrls.local[0];
  const page = await b.newPage();
  page.setDefaultTimeout(20000);
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  let connections = 0;
  await page.route("**/vm/server.json", (r) =>
    r.fulfill({ json: { available: true } }),
  );
  await page.routeWebSocket("**/linux", (socket) => {
    connections++;
    socket.onMessage(() =>
      socket.close({ code: 4005, reason: "Linux stopped" }),
    );
  });
  await page.goto(url + "?app=Terminal");
  const retry = page.getByRole("button", { name: "Retry Linux" });
  await retry.waitFor();
  assert.equal(page.url(), url);
  assert.match(
    await page.innerText("#Terminal .terminalNotice"),
    /Linux stopped/,
  );
  await page.click("nav [title=Files]");
  await page.getByText(/Open Terminal for recovery/).waitFor();
  await page.click("#Files [title=Close]");
  await retry.click();
  await page.waitForSelector("nav [title=Terminal]");
  await page.click("nav [title=Terminal]");
  await retry.waitFor();
  assert.equal(connections, 2);
  const manifest = await page.evaluate(async () =>
    (await fetch(document.querySelector("link[rel=manifest]").href)).json(),
  );
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.shortcuts.length, 4);
  for (const link of manifest.shortcuts) {
    await page.goto(new URL(link.url, url).href);
    await page.waitForSelector(
      "#" + new URL(link.url, url).searchParams.get("app"),
    );
  }
  assert.deepEqual(errors, []);
  console.log(
    "Standalone manifest, four app shortcuts, interrupted server, recovery and retry passed",
  );
} finally {
  await b.close();
  await server.close();
}
