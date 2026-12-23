import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  const p = await b.newPage({ viewport: { width: 1360, height: 840 } });
  p.setDefaultTimeout(180000);
  p.on("pageerror", (e) => console.error(e));
  const ready = () => p.getByText("Linux online", { exact: true }).waitFor();
  const app = (n) => p.locator('nav [title="' + n + '"]').click();
  await p.goto(process.env.URL || "http://localhost:4173");
  await ready();
  await app("Terminal");
  await p.locator("#Terminal .xterm").click();
  await p.keyboard.type(
    "mkdir lab; head -c 8192 /dev/zero | tr '\\000' x > lab/data; grep MemTotal /proc/meminfo > ram",
  );
  await p.keyboard.press("Enter");
  await p.waitForTimeout(1200);
  await app("Settings");
  const w = p.locator("#Settings"),
    rect = await w.boundingBox();
  await p.mouse.move(rect.x + 100, rect.y + 20);
  await p.mouse.down();
  await p.mouse.move(rect.x + 140, rect.y + 50, { steps: 6 });
  await p.mouse.up();
  assert.equal(Math.round((await w.boundingBox()).x - rect.x), 40);
  const toggle = w.locator('[title="Maximize or restore"]');
  await toggle.click();
  assert.equal((await w.boundingBox()).width, 1360);
  await toggle.click();
  await w.locator("input").first().fill("Ada");
  await w.locator("select").nth(1).selectOption("Dusk");
  await w.locator("select").nth(2).selectOption("16");
  await w.locator("select").nth(3).selectOption("false");
  await w.locator("select").nth(4).selectOption("Ctrl + J");
  await w.locator("select").nth(5).selectOption("192");
  await w.getByText("Save now").click();
  await w.getByText(/bytes saved/).waitFor();
  console.log(
    "Settings and window controls",
    await w.locator("output").innerText(),
  );
  await p.reload();
  await ready();
  assert.equal(await p.innerText("#user"), "Ada");
  await p.keyboard.press("Control+j");
  await p.locator("aside input").waitFor();
  await p.keyboard.press("Escape");
  await app("Files");
  await p.getByRole("button", { name: "lab/data" }).click();
  assert.equal((await p.inputValue("#Editor textarea")).length, 8192);
  console.log("192 MiB, keyboard and 8192-byte file restored");
  await app("Settings");
  await w.locator("select").nth(5).selectOption("384");
  await p.reload();
  await ready();
  await app("Files");
  await p.getByRole("button", { name: "lab/data" }).click();
  assert.equal((await p.inputValue("#Editor textarea")).length, 8192);
  console.log("384 MiB booted and restored");
} finally {
  await b.close();
}
