import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
  cacheDir: "node_modules/.vite-room",
});
const browser = await chromium.launch({ channel: "msedge" });
try {
  await server.listen();
  const page = await browser.newPage({
    viewport: { width: 1280, height: 800 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.route("**/vm/server.json", (r) =>
    r.fulfill({ json: { available: true } }),
  );
  await page.routeWebSocket("**/linux", (socket) => socket.onMessage(() => {}));
  await page.addInitScript(() => {
    localStorage.vira ??= JSON.stringify({ engine: "Server", ram: 512 });
  });
  const open = async () => page.click('nav [title="Study room"]');
  await page.goto(server.resolvedUrls.local[0]);
  await open();
  const room = page.locator('[id="Study room"]');
  await room.getByText("Change scenery").click();
  await room.getByRole("button", { name: "Forest" }).click();
  assert.equal(
    await room.locator(".room-scene").getAttribute("data-scene"),
    "forest",
  );
  const plant = room.getByRole("button", { name: "Plant: drag or use arrow keys to move" });
  await plant.focus();
  await page.keyboard.press("ArrowRight");
  assert.equal(await plant.evaluate(el => el.style.left), "20%");
  const lamp = room.getByRole("button", { name: "Lamp: drag or use arrow keys to move" });
  const surface = await room.locator('.room-surface').boundingBox();
  const lampBox = await lamp.boundingBox();
  await page.mouse.move(lampBox.x + lampBox.width / 2, lampBox.y + lampBox.height / 2);
  await page.mouse.down();
  await page.mouse.move(surface.x + surface.width * .7, surface.y + surface.height * .6);
  await page.mouse.up();
  assert.ok(parseFloat(await lamp.evaluate(el => el.style.left)) > 65);
  await room.getByLabel("New study task").fill("Review Python loops");
  await room.locator(".room-task-form button").click();
  await room
    .getByLabel("Vision board idea")
    .fill("Build my first data project");
  await room.locator(".room-vision-form button").click();
  await room.getByLabel("Complete Review Python loops").check();
  await room.getByText("1 / 1 done").waitFor();
  await room.getByText("Today’s plan complete · 1 step").waitFor();
  await room.getByLabel("Session length").selectOption("15");
  await room.getByRole("button", { name: "Start focus" }).click();
  await page.waitForFunction(
    () => JSON.parse(localStorage.vira).personal.until > Date.now(),
  );
  await page.reload();
  await open();
  assert.equal(await plant.evaluate(el => el.style.left), "20%");
  assert.ok(parseFloat(await lamp.evaluate(el => el.style.left)) > 65);
  await room.getByRole('button', {name:'Reset arrangement'}).click();
  assert.equal(await plant.evaluate(el => el.style.left), "18%");
  assert.equal(await lamp.evaluate(el => el.style.left), "52%");
  assert.equal(
    await room.locator(".room-scene").getAttribute("data-scene"),
    "forest",
  );
  assert.equal(
    await room.getByLabel("Complete Review Python loops").isChecked(),
    true,
  );
  await room.getByText("Build my first data project").waitFor();
  await room.getByRole("button", { name: "End focus" }).waitFor();
  for (const width of [320, 390, 720, 1280]) {
    await page.setViewportSize({ width, height: 800 });
    assert.ok(
      await room
        .locator(".panel")
        .evaluate((n) => n.scrollWidth <= n.clientWidth + 1),
      "Room overflow " + width,
    );
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await room.screenshot({ path: "cache/study-room.png" });
  page.once("dialog", (dialog) => dialog.accept());
  await room.getByRole("button", { name: "End focus" }).click();
  assert.equal(
    await page.evaluate(() => JSON.parse(localStorage.vira).personal.until),
    0,
  );
  await room
    .getByRole("button", { name: "Remove idea Build my first data project" })
    .click();
  assert.deepEqual(
    await page.evaluate(
      () => JSON.parse(localStorage.vira).personal.room.vision,
    ),
    [],
  );
  assert.deepEqual(errors, []);
  console.log(
    "Study room scenery, tasks, vision board, focus recovery and mobile widths passed",
  );
} finally {
  await browser.close();
  await server.close();
}
