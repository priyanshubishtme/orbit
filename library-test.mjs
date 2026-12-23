import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const courses = JSON.parse(readFileSync("library.json"));
assert.equal(courses.flatMap((c) => c.stages).length, 263);
for (const course of courses) {
  for (const stage of course.stages) {
    assert.doesNotMatch(stage.body, /\{\{|your_program\.sh/);
    assert.ok(stage.body.trim().length && stage.title);
  }
}
const solutions = {
  shell: "print('$ ',end='')",
  grep: "import sys\nsys.exit(0 if sys.argv[2] in sys.stdin.read() else 1)",
  git: "from pathlib import Path\nPath('.git/objects').mkdir(parents=True)\nPath('.git/refs').mkdir()\nPath('.git/HEAD').write_text('ref: refs/heads/main')",
  sqlite:
    "import sys\nprint(int.from_bytes(open(sys.argv[1],'rb').read()[16:18],'big'))",
};
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  const p = await b.newPage({
    viewport: { width: 1450, height: 900 },
    reducedMotion: "reduce",
  });
  p.setDefaultTimeout(95000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto("http://127.0.0.1:4180");
  await p.click("nav [title=Academy]");
  await p.getByText("CodeCrafters · 6 projects").click();
  const side = p.locator("#Academy .side");
  await side.locator("input").fill("prompt");
  assert.ok((await side.locator("div button").count()) < 76);
  await side.locator("input").fill("");
  await p.screenshot({ path: "cache/import.png" });
  await p.getByText("Linux online", { exact: true }).waitFor();
  for (const c of courses) {
    await side.locator("select").selectOption(c.course);
    assert.equal(await side.locator("div button").count(), c.stages.length);
    await p.getByText("Edit Python starter", { exact: true }).click();
    const code = p.locator("#Editor textarea");
    await code.waitFor();
    assert.equal(await code.inputValue(), c.starter);
    const solution =
      solutions[c.course] ||
      "import socket\nsocket.create_server(('127.0.0.1'," +
        (c.course === "redis" ? 6379 : 4221) +
        ")).accept()";
    await code.fill(solution);
    await p.locator("#Editor button.primary").first().click();
    await p.waitForFunction(
      () => document.querySelector("#Editor .bar b").textContent === "Editor",
    );
    await p.click("#Editor [title=Close]");
    await p.getByText("Check first stage").click();
    const out = p.locator("#Academy .project output");
    await p.waitForFunction(() =>
      /passed|saved program/.test(
        document.querySelector("#Academy .project output").textContent,
      ),
    );
    assert.match(await out.innerText(), /passed/);
    console.log(c.course, c.stages.length, "starter and first stage passed");
  }
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
