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
        network: true,
      });
  });
  await p.goto(process.env.URL || "http://127.0.0.1:4180");
  const app = (name) => p.click('nav [title="' + name + '"]');
  await p.getByText("Linux online", { exact: true }).waitFor();
  await app("Store");
  for (const name of ["xcalc", "xclock", "xterm"]) {
    const row = p.locator("#Store .entry").filter({ hasText: name });
    await row.getByText("Download").click();
    await row.locator('pre,button:text-is("Open")').first().waitFor();
    assert.equal(await row.locator("pre").count(), 0, await row.innerText());
    await row.getByText("Open").click();
    const canvas = p.locator("#Display canvas[data-rendered]");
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
      await p.keyboard.type("touch graphical");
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
    await row.getByText("Uninstall").click();
    await row.getByText("Download").waitFor();
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
