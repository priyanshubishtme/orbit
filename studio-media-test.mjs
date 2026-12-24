import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { preview } from "vite";
const server = await preview({ preview: { host: "127.0.0.1", port: 0 } });
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
try {
  const p = await browser.newPage({ viewport: { width: 1240, height: 760 } });
  p.setDefaultTimeout(12000);
  const faults = [];
  p.on("pageerror", (e) => faults.push(e.message));
  await p.addInitScript(() => {
    localStorage.vira ??= JSON.stringify({ engine: "Server", apps: ["Keys"] });
  });
  await p.route("**/vm/server.json", (route) =>
    route.fulfill({ json: { available: true } }),
  );
  await p.routeWebSocket("**/linux", (socket) => socket.onMessage(() => {}));
  await p.goto(server.resolvedUrls.local[0]);
  const app = (name) => p.click('nav [title="' + name + '"]');
  const click = (name) =>
    p.getByRole("button", { name, exact: true }).first().click();
  const bytes = Buffer.alloc(160044);
  bytes.write("RIFF");
  bytes.writeUInt32LE(bytes.length - 8, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  for (const [pos, value] of [
    [20, 1],
    [22, 1],
    [24, 8000],
    [28, 16000],
    [32, 2],
    [34, 16],
  ])
    bytes.writeUInt16LE(value, pos);
  bytes.write("data", 36);
  bytes.writeUInt32LE(bytes.length - 44, 40);
  await app("Academy");
  await click("Study library");
  await click("Web");
  await p.getByLabel("Find a teacher or subject").fill("odin");
  await click("Mark done");
  await p.getByText("1 / 7 exercises").waitFor();
  await click("Take notes");
  assert.match(await p.inputValue("#Notes textarea"), /theodinproject/);
  await p.click("#Notes [title=Close]");
  await p.click("#Academy [title=Close]");
  await app("Notes");
  await p.locator(".template-picker summary").click();
  await click("Project");
  await click("Preview");
  await p.getByLabel("Complete task 2").check();
  await click("Write");
  assert.match(await p.inputValue("#Notes textarea"), /\[x\] Test a failure/);
  await p.setInputFiles("#Notes input[type=file]", {
    name: "chapter.md",
    mimeType: "text/markdown",
    buffer: Buffer.from("## Outline\n\nOne idea"),
  });
  await p.waitForFunction(() =>
    document.querySelector("#Notes textarea")?.value.includes("One idea"),
  );
  await click("Duplicate");
  assert.equal(await p.getByLabel("Note title").inputValue(), "chapter · copy");
  await p.click("#Notes [title=Close]");
  console.log(
    "Note templates, interactive checklist, import and duplicate passed",
  );
  await app("Player");
  await p.setInputFiles("#Player input[type=file]", {
    name: "test.wav",
    mimeType: "audio/wav",
    buffer: bytes,
  });
  await click("Pause");
  await p.getByLabel("Seek in recording").fill("4");
  await click("Mark point");
  await click("Keep offline");
  await p.getByLabel("Export test.wav").waitFor();
  await p.reload();
  await app("Player");
  await click("test.wav");
  await click("Pause");
  await click("0:04");
  await click("Loop");
  assert.equal(
    await p.locator("video").evaluate((v) => v.loop && v.currentTime === 4),
    true,
  );
  const exported = p.waitForEvent("download");
  await click("Export test.wav");
  assert.equal((await exported).suggestedFilename(), "test.wav");
  await p.screenshot({ path: "cache/offline.png" });
  await p.click("#Player [title=Close]");
  await app("Keys");
  await p.getByLabel("Typing exercise").selectOption({ index: 1 });
  await click("Play");
  await p
    .getByLabel("Type the line")
    .fill("Street lights swim in silver lanes");
  await p.getByText(/Line 2 of 4/).waitFor();
  await click("Stop");
  await p
    .getByLabel("Backing track")
    .selectOption({ label: "Offline · test.wav" });
  await p.getByLabel("Practice text").fill("one\ntwo");
  await click("Play");
  await p.getByLabel("Type the line").fill("one");
  await p.getByText(/Line 2 of 2/).waitFor();
  await p.screenshot({ path: "cache/keys-music.png" });
  await p.click("#Keys [title=Close]");
  console.log("Keys song, stored recording and custom lines passed");
  await app("Player");
  p.once("dialog", (d) => d.accept());
  await click("Remove test.wav");
  await p.getByLabel("Export test.wav").waitFor({ state: "detached" });
  assert.deepEqual(faults, []);
  console.log(
    "Player transport, offline storage across reload, cues, export and removal passed",
  );
} finally {
  await browser.close();
  await server.close();
}
