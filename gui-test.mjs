import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(440000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    if (!localStorage.vira)
      localStorage.vira = JSON.stringify({
        engine: "Server",
        ram: 1536,
        network: false,
      });
  });
  await p.goto(process.env.URL || "http://127.0.0.1:4180");
  const app = (name) => p.click('nav [title="' + name + '"]');
  await p.getByText("Linux online", { exact: true }).waitFor();

  for (const name of ["xcalc", "xclock", "xterm"]) {
    await app("Display");
    await p
      .locator("#Display .linux-grid button")
      .filter({ hasText: name })
      .click();
    const canvas = p.locator("#Display canvas[data-rendered]:visible");
    await canvas.waitFor({ timeout: 30000 });
    await p.waitForFunction(
      () => {
        const c = document.querySelector("#Display canvas");
        return (
          c &&
          c
            .getContext("2d")
            .getImageData(0, 0, 680, 420)
            .data.reduce(
              (count, n, i) => count + Number(i % 4 === 0 && n > 100),
              0,
            ) > 500
        );
      },
      null,
      { timeout: 30000 },
    );
    await p.waitForTimeout(1500);
    await canvas.screenshot({ path: "cache/" + name + ".png" });
    if (name === "xterm") {
      await canvas.click({ position: { x: 65, y: 55 } });
      await p.keyboard.type("export ORBIT_NAME=graphical");
      await p.keyboard.press("Enter");
      await p.waitForSelector("#Display canvas[aria-busy=false]");
      await p.click("#Display .x-sessions button:first-child");
      await p.getByLabel("New display size").selectOption("wide");
      await p
        .locator("#Display .linux-grid button")
        .filter({ hasText: "xclock" })
        .click();
      await canvas.waitFor({ timeout: 45000 });
      assert.equal(await canvas.getAttribute("width"), "1024");
      await p
        .getByText("Actual size", { exact: true })
        .filter({ visible: true })
        .click();
      assert.equal(await canvas.evaluate((c) => c.clientWidth), 1024);
      await p.locator("#Display .x-sessions button:first-child").click();
      await p.getByLabel("New display size").selectOption("large");
      await p
        .locator("#Display .linux-grid button")
        .filter({ hasText: "xcalc" })
        .click();
      await canvas.waitFor({ timeout: 45000 });
      assert.equal(await canvas.getAttribute("width"), "1280");
      assert.equal(
        await p.locator("#Display canvas[data-rendered]").count(),
        3,
      );
      await p.mouse.move(
        ...(await canvas.evaluate((c) => {
          const { left, top } = c.getBoundingClientRect();
          return [left + 35, top + 100];
        })),
      );
      await p.mouse.down();
      await p.mouse.move(180, 180, { steps: 10 });
      await p.mouse.up();
      await p.waitForSelector("#Display canvas[aria-busy=false]:visible");
      p.once("dialog", (d) => d.accept());
      await p
        .getByText("End session", { exact: true })
        .filter({ visible: true })
        .click();
      await p
        .locator("#Display .x-sessions button")
        .filter({ hasText: "xterm" })
        .click();
      assert.equal(
        await p.locator("#Display canvas[data-rendered]").count(),
        2,
      );
      await canvas.focus();
      await p.keyboard.type('touch "$ORBIT_NAME"');
      await p.keyboard.press("Enter");
      await p.waitForTimeout(8500);
      await canvas.screenshot({ path: "cache/input.png" });
      await app("Files");
      await p
        .getByText("graphical", { exact: true })
        .waitFor({ timeout: 30000 });
      await p.click("#Files [title=Close]");
    }
    console.log(name, "rendered");
    await p.click("#Display [title=Close]");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
