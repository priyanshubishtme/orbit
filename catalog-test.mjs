import { chromium } from "playwright-core";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  const p = await b.newPage({ viewport: { width: 1400, height: 900 } });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.goto(process.env.URL || "http://localhost:4173/");
  await p.click("nav [title=Academy]");
  await p.getByText("CodeCrafters · 12 projects").click();
  await p.locator("[data-course=shell]").waitFor();
  assert.equal(await p.locator(".project-grid button").count(), 12);
  await p.locator("[data-course=shell]").click();
  for (const course of JSON.parse(readFileSync("library.json"))) {
    await p.getByLabel("CodeCrafters course").selectOption(course.course);
    const titles = await p.evaluate(() => {
      const output = [];
      while (true) {
        const panel = document.querySelector("#Academy .cc");
        const md = panel.querySelector(":scope > div:last-of-type");
        if (
          !md?.textContent.trim() ||
          /\{\{[#^a-z=/]|your_program\.sh/.test(md.textContent) ||
          md.querySelector("script,iframe,img")
        )
          throw Error("Unexpected stage output");
        output.push(panel.querySelector("h1").textContent);
        const next = [...panel.querySelectorAll("button")].find(
          (b) => b.textContent === "Next",
        );
        if (!next) break;
        if (output.length > 150) throw Error("Navigation loop");
        next.click();
      }
      return output;
    });
    assert.deepEqual(
      titles,
      course.stages.map((s) => s.title),
    );
    console.log(course.course, titles.length, "stages rendered");
  }
  await p.getByText("Mark reviewed", { exact: true }).click();
  await p.reload();
  await p.click("nav [title=Academy]");
  await p.getByText("CodeCrafters · 12 projects").click();
  await p.getByText("Reviewed ✓", { exact: true }).waitFor();
  assert.deepEqual(errors, []);
  console.log("Review progress restored");
} finally {
  await b.close();
}
