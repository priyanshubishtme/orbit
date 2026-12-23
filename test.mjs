import { chromium } from "playwright-core";
import { lessons } from "./courses.js";
import assert from "node:assert/strict";
import { createServer } from "vite";
const server = await createServer({
  server: { host: "127.0.0.1", port: 5782, hmr: false, watch: null },
  optimizeDeps: { entries: ["index.html"] },
  cacheDir: "node_modules/.vite-tests",
});
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  await server.listen();
  const p = await b.newPage();

  p.on("pageerror", (e) => console.error(e));
  p.on("console", (m) => {
    if (m.type() === "error") console.error(m.text());
  });
  await p.addInitScript(() => {
    if (window === top && !sessionStorage.getItem("seeded")) {
      localStorage.vira = JSON.stringify({
        personal: {
          tracking: true,
          until: 0,
          tasks: {
            "2020-1-1": [
              { text: "Carry me", done: false },
              { text: "Finished", done: true },
            ],
          },
        },
      });
      sessionStorage.setItem("seeded", "1");
    }
  });
  await p.goto(server.resolvedUrls.local[0]);
  await p.waitForFunction(
    () =>
      document.body.innerText.includes("Linux online") ||
      document.title === "Linux online",
    null,
    { timeout: 90000 },
  );
  console.log("Booted");
  await p.click('nav [title="Me"]');
  const me = p.locator("#Me");

  await me.getByRole("button", { name: "Carry unfinished tasks" }).click();
  assert.equal(
    await me.getByRole("checkbox", { name: "Complete Carry me" }).count(),
    1,
  );
  assert.equal(
    await me.getByRole("checkbox", { name: "Complete Finished" }).count(),
    0,
  );
  assert.equal(
    await me.getByRole("button", { name: "Carry unfinished tasks" }).count(),
    0,
  );
  assert.ok(
    await p.evaluate(
      () =>
        JSON.parse(localStorage.vira).personal.tasks["2020-1-1"][0].carriedTo,
    ),
  );
  await me.getByPlaceholder("Add a task").fill("Test task");
  await me.getByPlaceholder("Add a task").press("Enter");
  const taskBox = me.getByRole("checkbox", { name: "Complete Test task" });
  await taskBox.check();
  const taskLabel = me.getByText("Test task", { exact: true });
  assert.equal(
    await taskLabel.evaluate((el) => el.style.textDecoration),
    "line-through",
  );
  await taskBox.uncheck();
  assert.equal(await taskLabel.evaluate((el) => el.style.textDecoration), "");

  const rpc = (action, data) =>
    p.evaluate(
      async (a) => {
        const entry = performance
          .getEntriesByType("resource")
          .find((item) => new URL(item.name).pathname === "/machine.js");
        return (await import(entry.name)).request(...a);
      },
      [action, data],
    );
  assert.equal(lessons.length, 90);
  let fails = [];
  for (const l of lessons) {
    if (
      process.env.RECHECK &&
      !process.env.RECHECK.split(",").includes(String(l.day))
    ) {
      await rpc("write", [l.filename, l.solution]);
      continue;
    }
    await rpc("write", [l.filename, l.starter || "echo incorrect"]);
    let [bad] = await rpc("test", l.test);
    await rpc("write", [l.filename, l.solution]);
    let [code, msg] = await rpc("test", l.test);
    console.log(l.day, bad, code, msg.slice(-300));
    if (!bad || code) fails.push(l.day);
  }
  assert.deepEqual(fails, []);
} finally {
  await b.close();
  await server.close();
}
