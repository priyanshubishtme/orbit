import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
const p = await b.newPage({ viewport: { width: 1360, height: 820 } });
const errors = [];
p.on("pageerror", (e) => {
  console.error(e);
  errors.push(e.message);
});
p.on("dialog", (d) => d.accept());
p.setDefaultTimeout(9000);
const app = (name) => p.click('nav [title="' + name + '"]');
const click = (name, label) =>
  p
    .locator("#" + name)
    .getByRole("button", { name: label, exact: true })
    .click();
const close = (name) => p.click("#" + name + " [title=Close]");
try {
  await p.goto(process.env.URL || "http://localhost:4173");
  await p.waitForSelector(".clock");
  await p.screenshot({ path: "cache/desk.png" });
  await app("Me");
  await p.fill("#Me form input", "Practice five commands");
  await click("Me", "Add");
  await p.getByText("Practice five commands").waitFor();
  await p.click("#Me summary");
  await p.locator("#Me").getByLabel("Player", { exact: true }).check();
  await click("Me", "Start focus · minutes");
  await app("Browser");
  assert.equal(await p.locator("#Browser").count(), 0);
  await app("Player");
  await close("Player");
  await app("Notes");
  await click("Notes", "New note");
  await p.fill("#Notes textarea", "Remember syscalls");
  await p.waitForTimeout(2200);
  await close("Notes");
  await click("Me", "Refresh");
  await p.screenshot({ path: "cache/myday.png" });
  await click("Me", "End focus");
  await close("Me");
  await app("Browser");
  await p.fill("#Browser form input", "example.org");
  await click("Browser", "Bookmark");
  await p.getByText("https://example.org/ ↗", { exact: true }).waitFor();
  await close("Browser");
  assert.equal(await p.locator('nav [title="Assistant"]').count(), 0);
  await app("Player");
  const bytes = Buffer.alloc(16044);
  bytes.write("RIFF");
  bytes.writeUInt32LE(16036, 4);
  bytes.write("WAVEfmt ", 8);
  bytes.writeUInt32LE(16, 16);
  bytes.writeUInt16LE(1, 20);
  bytes.writeUInt16LE(1, 22);
  bytes.writeUInt32LE(8000, 24);
  bytes.writeUInt32LE(16000, 28);
  bytes.writeUInt16LE(2, 32);
  bytes.writeUInt16LE(16, 34);
  bytes.write("data", 36);
  bytes.writeUInt32LE(16000, 40);
  await p.setInputFiles("#Player input[type=file]", {
    name: "sample.wav",
    mimeType: "audio/wav",
    buffer: bytes,
  });
  await p.waitForFunction(() => document.querySelector("video").readyState > 0);
  await click("Player", "Timestamp note");
  assert.ok((await p.inputValue("#Notes textarea")).includes("0:"));
  await close("Notes");
  const recording = await p.evaluate(async () => {
    const c = document.createElement("canvas");
    c.width = 96;
    c.height = 64;
    const g = c.getContext("2d");
    const stream = c.captureStream(12);
    const rec = new MediaRecorder(stream, {
      mimeType: "video/webm;codecs=vp8",
    });
    const chunks = [];
    rec.ondataavailable = (e) => chunks.push(e.data);
    const stopped = new Promise((r) => (rec.onstop = r));
    rec.start();
    for (let frame = 0; frame < 12; frame++) {
      g.fillStyle = frame % 2 ? "green" : "black";
      g.fillRect(0, 0, 96, 64);
      await new Promise((r) => setTimeout(r, 90));
    }
    rec.stop();
    await stopped;
    stream.getTracks().forEach((t) => t.stop());
    return Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()));
  });
  await p.setInputFiles("#Player input[type=file]", {
    name: "lecture.webm",
    mimeType: "video/webm",
    buffer: Buffer.from(recording),
  });
  assert.ok(recording.length > 0, "Could not create the VP8 sample");
  await p.waitForFunction(
    () =>
      document.querySelector("video").videoWidth === 96 ||
      document.querySelector("video").error,
    null,
    { timeout: 20000 },
  );
  assert.equal(
    await p.locator("video").evaluate((v) => v.error?.message || v.videoWidth),
    96,
  );
  await p.locator("video").evaluate((v) => {
    v.muted = true;
    return v.play();
  });
  await p.waitForFunction(
    () => document.querySelector("video").currentTime > 0.2,
  );
  console.log("VP8 video played");
  await close("Player");
  console.log(
    "Me, focus restrictions, notes, bookmarks, private app exclusion and media passed",
  );
  await app("Store");
  for (const name of ["Sketch", "Soundscape", "Keys"]) {
    const r = p.locator("#Store .entry").filter({ hasText: name });
    await r.getByText("Install").click();
    await r.getByText("Open").click();
    if (name === "Sketch") {
      await p.click("#Sketch canvas");
      await click(name, "Undo");
    }
    if (name === "Soundscape") {
      await click(name, "Play");
      await click(name, "Pause");
    }
    if (name === "Keys") {
      await p.fill(
        '#Keys input[aria-label="Type the line"]',
        "return input.trim()",
      );
      await p
        .getByText(/WPM   ·/)
        .waitFor({ timeout: 1500 })
        .catch(async () => assert.match(await p.innerText("#Keys p"), /WPM/));
    }
    await close(name);
    await r.getByText("Remove").click();
    console.log(name);
  }
  await close("Store");
  await app("Academy");
  await p.screenshot({ path: "cache/academy.png" });
  await click("Academy", "Lesson note");
  await close("Notes");
  await p.setViewportSize({ width: 390, height: 820 });
  await p.screenshot({ path: "cache/phone.png" });
  assert.deepEqual(errors, []);
  console.log("Desktop checks passed");
} catch (e) {
  await p.screenshot({ path: "cache/desktop-error.png" });
  throw e;
} finally {
  await b.close();
}
