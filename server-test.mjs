import { mkdtemp, writeFile, rm } from "node:fs/promises";
import { join, basename } from "node:path";
import { tmpdir } from "node:os";
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
const p = await b.newPage();
const errors = [];
p.setDefaultTimeout(65000);
p.on("pageerror", (e) => errors.push(e.message));
const app = (n) => p.click('nav [title="' + n + '"]');
const click = (name, label) =>
  p
    .locator("#" + name)
    .getByRole("button", { name: label, exact: true })
    .click();
try {
  await p.goto(process.env.URL || "http://127.0.0.1:4180");
  await app("Assistant");
  await p.fill("#Assistant form input", "What is an operating system?");
  await click("Assistant", "Read Wikipedia");
  await p.waitForSelector("#Assistant .reference p");
  console.log("Wikipedia OK");
  await p
    .getByText("Linux online", { exact: true })
    .waitFor({ timeout: 140000 });
  await app("Files");
  await p.waitForSelector("#Files .entry, #Files p:last-child");
  await p
    .locator("#Files input[type=file]")
    .first()
    .setInputFiles({
      name: "test.py",
      mimeType: "text/plain",
      buffer: Buffer.from("print(6*7)"),
    });
  await p
    .locator('#Files .entry[data-path="test.py"]')
    .click({ button: "right" });
  await p
    .getByRole("menu", { name: "Actions" })
    .getByRole("menuitem", { name: "Open" })
    .click();
  await click("Editor", "Run saved file");
  await p.getByText(/42\s+Exit 0/).waitFor();
  console.log("Editor ran imported Python");
  await p.click("#Editor [title=Close]");
  p.once("dialog", (d) => d.accept("work/program.py"));
  await click("Files", "Move");
  await click("Files", "work/program.py");
  assert.equal(await p.inputValue("#Editor textarea"), "print(6*7)");
  await p.click("#Editor [title=Close]");
  const dir = await mkdtemp(join(tmpdir(), "Orbit's modules-"));
  try {
    await writeFile(join(dir, "numbers_lab.py"), "def double(x): return x*2");
    await writeFile(
      join(dir, "test_numbers.py"),
      "import unittest, numbers_lab\nclass Lab(unittest.TestCase):\n    def test_double(self): self.assertEqual(numbers_lab.double(21),42)",
    );
    await writeFile(join(dir, ".env"), "skip this");
    await p.locator("#Files input[type=file]").last().setInputFiles(dir);
    await p
      .getByText(basename(dir) + "/numbers_lab.py", { exact: true })
      .waitFor();
    assert.equal(await p.locator("#Files").getByText(/\.env/).count(), 0);
    await click("Files", "Test modules");
    await p.waitForFunction(
      () =>
        document.querySelector("#Files pre")?.textContent?.includes("Exit") ||
        !document
          .querySelector("#Files pre")
          ?.textContent?.startsWith("Running"),
    );
    console.log("Unittest result", await p.locator("#Files pre").textContent());
    await p
      .locator("#Files pre")
      .filter({ hasText: /Exit 0[\s\S]*Ran 1 test[\s\S]*OK/ })
      .waitFor();
    console.log("Folder import, hidden file exclusion and unittest passed");
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
  const batch = Array.from({ length: 40 }, (_, i) => ({
    name: "module" + i + ".py",
    mimeType: "text/plain",
    buffer: Buffer.from("value = " + i),
  }));
  const multi = p.locator("#Files input[type=file]").first();
  await multi.setInputFiles(batch);
  await p.getByText("module39.py", { exact: true }).waitFor();
  assert.equal(await p.locator('#Files [data-path^="module"]').count(), 40);
  await multi.setInputFiles(batch);
  await p.getByText(/Already exists in selection/).waitFor();
  console.log("40 modules imported, duplicate batch blocked");
  await app("Academy");
  await click("Academy", "Edit day1.sh");
  await p.fill("#Editor textarea", 'echo "hello, orbit"');
  await click("Editor", "Save");
  await p.getByText(/Saved ~/).waitFor();
  await click("Editor", "Lesson tests");
  await p.getByText("Passed · Day 1").waitFor();
  console.log("Move, editor and Academy passed on Linux server");
  await p.click("#Academy [title=Close]");
  await p.click("#Editor [title=Close]");
  await app("Files");
  if (!(await p.locator("#Files").isVisible())) await app("Files");
  const body = "orbit".repeat(11000);
  await p
    .locator("#Files input[type=file]")
    .first()
    .setInputFiles({
      name: "large.txt",
      mimeType: "text/plain",
      buffer: Buffer.from(body),
    });
  await click("Files", "large.txt");
  await p.waitForFunction(
    () => document.querySelector("#Editor input")?.value === "large.txt",
  );
  assert.ok(
    (await p.inputValue("#Editor textarea")) === body,
    "Expected byte-for-byte large file match",
  );
  await p.reload();
  await p
    .getByText("Linux online", { exact: true })
    .waitFor({ timeout: 150000 });
  await app("Files");
  await click("Files", "large.txt");
  await p.waitForFunction(
    () => document.querySelector("#Editor input")?.value === "large.txt",
  );
  assert.ok(
    (await p.inputValue("#Editor textarea")) === body,
    "Expected byte-for-byte large file match",
  );
  console.log("Multi-chunk transfer and reboot passed");
  assert.deepEqual(errors, []);
} catch (e) {
  console.error(errors);
  await p.screenshot({ path: "cache/server-error.png" });
  throw e;
} finally {
  await b.close();
}
