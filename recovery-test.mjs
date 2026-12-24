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
  // Simulate a transport reset after the WebSocket opens. A reconnect is
  // allowed before any control traffic. Simulate an empty reset, a kernel
  // console reset, then a loss after the control channel is active.
  await page.addInitScript(() => {
    const stopped = location.hash === "#stopped";
    window.attempts = 0;
    const Original = window.WebSocket;
    window.WebSocket = class {
      constructor(url, ...args) {
        if (!url.endsWith("/linux")) return new Original(url, ...args);
        window.attempts++;
        setTimeout(() => this.onopen(), 20);
      }
      send(data) {
        if (typeof data !== "string") throw Error("Unexpected command replay");
        if (window.attempts > 1)
          this.onmessage({
            data: new Uint8Array([window.attempts - 2, 65]).buffer,
          });
        this.onclose({
          code: stopped ? 4011 : window.attempts === 2 ? 4011 : 1006,
          reason: "",
        });
      }
    };
  });
  await page.goto(url + "?app=Terminal");
  await retry.waitFor();
  assert.equal(await page.evaluate(() => window.attempts), 3);
  assert.match(
    await page.innerText("#Terminal .terminalNotice"),
    /Linux server disconnected/,
  );
  await page.addInitScript(() => {
    localStorage.vira = JSON.stringify({
      engine: "Server",
      network: true,
      drive: 0,
      ram: 1024,
    });
  });
  await page.goto(url + "?app=Terminal");
  await retry.waitFor();
  assert.equal(await page.evaluate(() => window.attempts), 1);
  // A confirmed serial interruption before any control traffic is safe to retry.
  await page.goto(url + "?app=Terminal&test=early#stopped");
  await retry.waitFor();
  assert.equal(await page.evaluate(() => window.attempts), 3);
  assert.deepEqual(errors, []);
  console.log(
    "Standalone manifest, four app shortcuts, interrupted server, recovery and retry passed",
  );
} finally {
  await b.close();
  await server.close();
}
