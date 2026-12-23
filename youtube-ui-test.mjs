import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5791, strictPort: true, hmr: false },
  cacheDir: "node_modules/.vite-youtube-test",
});
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  await server.listen();
  const p = await b.newPage();
  await p.route("https://www.youtube-nocookie.com/**", (route) =>
    route.fulfill({ contentType: "text/html", body: "<html></html>" }),
  );
  await p.goto(server.resolvedUrls.local[0]);
  await p.click('nav [title="Player"]');
  const player = p.locator("#Player");
  const frame = player.locator('iframe[title="YouTube video"]');
  const input = player.getByLabel("YouTube video URL or ID");
  assert.equal(await frame.isHidden(), true);
  await input.fill("https://youtu.be/abcDEF123_-?t=45");
  await player.getByRole("button", { name: "Play here", exact: true }).click();
  assert.equal(
    await frame.getAttribute("src"),
    "https://www.youtube-nocookie.com/embed/abcDEF123_-?start=45",
  );
  assert.equal(await frame.isVisible(), true);
  await p.evaluate(() => {
    window.open = (...args) => {
      window.__opened = args;
    };
  });
  await player.getByRole("button", { name: "Open on YouTube" }).click();
  assert.deepEqual(await p.evaluate(() => window.__opened), [
    "https://www.youtube.com/watch?v=abcDEF123_-&t=45s",
    "_blank",
    "noopener,noreferrer",
  ]);
  await p.evaluate(() => {
    window.__opened = null;
  });
  await player.getByRole("button", { name: "Stop YouTube" }).click();
  assert.equal(await frame.getAttribute("src"), "about:blank");
  assert.equal(await frame.isHidden(), true);
  await input.fill("https://youtube.com.evil.test/watch?v=abcDEF123_-");
  await player.getByRole("button", { name: "Open on YouTube" }).click();
  assert.equal(await p.evaluate(() => window.__opened), null);
  await player.getByRole("button", { name: "Play here", exact: true }).click();
  assert.equal(await frame.getAttribute("src"), "about:blank");
  await player
    .getByRole("button", { name: "Play Linux for beginners here" })
    .click();
  assert.notEqual(await frame.getAttribute("src"), "about:blank");
  await p.click('nav [title="Player"]');
  await p.waitForFunction(
    () =>
      document.querySelector("#Player iframe").getAttribute("src") ===
      "about:blank",
    null,
    { timeout: 3000 },
  );
} finally {
  await b.close();
  await server.close();
}
