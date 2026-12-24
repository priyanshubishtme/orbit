import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
p.setDefaultTimeout(45000);
p.on("pageerror", (e) => console.error(e));
p.on("console", (m) => {
  if (m.type() === "error") console.error(m.text());
});
p.on("dialog", (d) => d.accept());
const click = (s) => p.locator(s).click(),
  app = (name) => click('nav [title="' + name + '"]'),
  button = (id, name) =>
    p
      .locator("#" + id)
      .getByRole("button", { name, exact: true })
      .click();
const ready = () =>
  p.getByText("Linux online", { exact: true }).waitFor({ timeout: 180000 });
try {
  fs.mkdirSync("cache", { recursive: true });
  await p.goto(process.env.URL || "http://localhost:4173");
  await ready();
  assert.equal(await p.title(), "Orbit");
  assert.equal(await p.getByLabel("Open Orbit overview").innerText(), "Orbit");
  console.log("online");
  await app("Terminal");
  await click("#Terminal .xterm");
  await p.keyboard.type("echo linux-ok > proof.txt; uname -r; python3 -V");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(1800);
  await p.screenshot({ path: "cache/screen.png" });
  await app("Files");
  await button("Files", "proof.txt");
  assert.equal(await p.inputValue("textarea[aria-label=Code]"), "linux-ok\n");
  console.log("terminal, files");
  await click("#Editor [title=Close]");
  await click("#Files [title=Close]");
  await app("Academy");
  await button("Academy", "Edit day1.sh");
  await p.fill("#Editor textarea", 'echo "hello, orbit"');
  await button("Editor", "Save");
  await p.getByText(/Saved ~/).waitFor();
  await click("#Editor [title=Close]");
  await button("Academy", "Run tests");
  await p.getByText("Passed · Day 1").waitFor();
  console.log("editor, tests");
  await app("Store");
  for (const name of ["Calculator", "Focus", "Board"]) {
    const r = p.locator("#Store .entry").filter({ hasText: name });
    await r.getByText("Install").click();
    await r.getByText("Open").click();
    if (name === "Calculator") {
      for (const key of ["2", "+", "3", "="]) await button(name, key);
      assert.equal(await p.innerText("#Calculator output"), "5");
    } else if (name === "Focus") {
      await button(name, "Start");
      await button(name, "Pause");
      await button(name, "Reset");
    } else {
      await p.fill("#Board input", "task");
      await button(name, "Add");
      await click("#Board [type=checkbox]");
    }
    await click("#" + name + " [title=Close]");
    await r.getByText("Remove").click();
    console.log(name);
  }
  await click("#Store [title=Close]");
  await app("Launcher");
  await p.fill("aside input", "tokenize");
  await click("aside section button");
  await p.getByRole("heading", { name: "Tokenize a line" }).waitFor();
  await app("Settings");
  await p.locator("#Settings select").first().selectOption("Dark");
  const downloading = p.waitForEvent("download");
  await button("Settings", "Export");
  const path = await (await downloading).path();
  assert.equal((await downloading).suggestedFilename(), "orbit.json");
  const backup = JSON.parse(fs.readFileSync(path));
  assert.ok(backup.files["proof.txt"]);
  await p.reload();
  await ready();
  await app("Files");
  await button("Files", "proof.txt");
  assert.equal(await p.inputValue("#Editor textarea"), "linux-ok\n");
  console.log("search, export, reload");
  await app("Settings");
  await Promise.all([p.waitForEvent("load"), button("Settings", "Reset")]);
  await ready();
  await app("Files");
  await p.getByText(/Home is empty/).waitFor();
  await app("Settings");
  await Promise.all([
    p.waitForEvent("load"),
    p.locator("#Settings input[type=file]").setInputFiles(path),
  ]);
  await ready();
  await app("Files");
  await button("Files", "proof.txt");
  assert.equal(await p.inputValue("#Editor textarea"), "linux-ok\n");
  assert.equal(await p.locator("body").getAttribute("class"), "Dark");
  console.log("reset, restore passed");
} catch (e) {
  await p.screenshot({ path: "cache/error.png" });
  throw e;
} finally {
  await b.close();
}
