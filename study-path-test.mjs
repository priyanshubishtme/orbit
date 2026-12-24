import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
const p = await browser.newPage({
  viewport: { width: 1366, height: 768 },
  reducedMotion: "reduce",
});
const click = (selector, name) =>
  p.locator(selector).getByRole("button", { name, exact: true }).click();
const close = (name) => p.click("#" + name + " [title=Close]");
const errors = [];
p.on("pageerror", (e) => errors.push(e.message));
p.setDefaultTimeout(10000);
try {
  await p.goto(process.env.URL || "http://127.0.0.1:4180/");
  await p.locator(".summon").click();
  await click("#Assistant", "Set my goals");
  await click("#Me", "Continue");
  await p.getByText("Write a goal to guide your plan.").waitFor();
  await p.getByLabel("What should I call you?").fill("Sam");
  await p.getByLabel("What are you working on?").fill("Portfolio");
  await p
    .getByLabel("What do you want to achieve?")
    .fill("Ship my first website");
  await click("#Me", "Continue");
  assert.equal(await p.locator(".path-grid button").count(), 7);
  await p.getByText("Front-end development", { exact: true }).click();
  await click("#Me", "Continue");
  await p.getByLabel("Daily study target in minutes").fill("15");
  await click("#Me", "Save my plan");
  await click(".my-path", "Add to today");
  await p.getByText("In today’s tasks", { exact: true }).waitFor();
  await click(".my-path", "Continue · Day 71 · Escape text");
  await p.locator("#Academy h1").getByText("Escape text").waitFor();
  await close("Academy");
  await click(".my-path", "CodeCrafters · http-server");
  await p.waitForSelector("#Academy .cc");
  assert.equal(
    await p.getByLabel("CodeCrafters course").inputValue(),
    "http-server",
  );
  await close("Academy");
  await p
    .getByText("Linux online", { exact: true })
    .waitFor({ timeout: 100000 });
  await p.locator(".portfolio-lab summary").first().click();
  await click(".portfolio-lab", "Edit portfolio.html");
  const code = p.locator("#Editor textarea");
  await p.waitForFunction(() =>
    document
      .querySelector("#Editor textarea")
      ?.value.includes("Project journal"),
  );
  await click("#Editor", "Save");
  await p.getByText("Saved ~/portfolio.html", { exact: true }).waitFor();
  await close("Editor");
  await click(".portfolio-lab", "Check portfolio in Linux");
  await p
    .locator(".portfolio-lab output")
    .getByText(/Try again/)
    .waitFor({ timeout: 60000 });
  await click(".portfolio-lab", "Edit portfolio.html");
  await p.waitForFunction(() =>
    document
      .querySelector("#Editor textarea")
      ?.value.includes("Project journal"),
  );
  await code.fill(
    (await code.inputValue())
      .replace(
        "<main>",
        "<h1>Sam</h1><main><article><h2>A</h2><p>One</p></article><article><h2>B</h2><p>Two</p></article>",
      )
      .replace(
        "</style>",
        "@media (max-width: 600px) { main {grid-template-columns:1fr;} }</style>",
      ),
  );
  await click("#Editor", "Save");
  await p.waitForFunction(
    () => document.querySelector("#Editor .panel").dirty === false,
  );
  await close("Editor");
  await click(".portfolio-lab", "Check portfolio in Linux");
  await p
    .locator(".portfolio-lab output")
    .getByText(/keep your portfolio/)
    .waitFor({ timeout: 60000 });
  console.log("Incomplete and passing portfolio checks ran inside Linux");
  await click(".my-path", "Edit my plan");
  await click("#Me", "Continue");
  await p
    .locator(".path-grid strong")
    .getByText("Python", { exact: true })
    .click();
  await click("#Me", "Continue");
  await p.getByLabel("Measure my time in Orbit").uncheck();
  await click("#Me", "Save my plan");
  await p.locator(".my-path").getByText("Time tracking paused").waitFor();
  await close("Me");
  await p.getByText("Hi, Sam!", { exact: true }).waitFor();
  await click("#Assistant", "Study now · Day 81 with Notes");
  await p.waitForSelector("#Academy[data-snap=left]");
  await p.waitForSelector("#Notes[data-snap=right]");
  await close("Notes");
  await close("Academy");
  assert.equal(
    await p.evaluate(
      () =>
        Object.values(JSON.parse(localStorage.vira).personal.tasks)
          .flat()
          .filter((t) => t.text.includes("Day 81")).length,
    ),
    1,
  );
  await click("#Assistant", "Add apps");
  await click("#Store", "Add app");
  const add = () => click(".my-apps", "Add to Launcher");
  const name = p.getByLabel("App name", { exact: true });
  await name.fill("Reader");
  const source = p.getByLabel("App URL");
  await source.fill("javascript:alert(1)");
  await add();
  await p.locator(".my-apps [role=status]").getByText(/HTTPS/).waitFor();
  await source.fill("https://developer.mozilla.org/");
  await add();
  await p.getByText(/Reader added/).waitFor();
  await close("Store");
  console.log(
    "Guided setup, daily task, lesson, project, path change and website validation passed",
  );
  const linux = () =>
    p.getByText("Linux online", { exact: true }).waitFor({ timeout: 100000 });
  await linux();
  const app = (n) => p.click('nav [title="' + n + '"]');
  await app("Editor");
  for (const [file, code, title] of [
    ["stats.py", "print(6 * 7)", "Stats"],
    [
      "page.html",
      "<h1>My work</h1><script>document.body.remove()</script>",
      "Portfolio",
    ],
    ["idea.sh", "echo Orbit", "Idea"],
  ]) {
    await p.fill("#Editor input", file);
    await p.fill("#Editor textarea", code);
    await click("#Editor", "Save");
    await p.getByText("Saved ~/" + file, { exact: true }).waitFor();
    await click("#Editor", "Add as app");
    await p.waitForFunction(
      (file) =>
        document.querySelector(".my-apps select:last-of-type")?.value === file,
      file,
    );
    await name.fill(title);
    await add();
    await p
      .getByText(title + " added. Search for it in Launcher.", { exact: true })
      .waitFor();
    await close("Store");
  }
  await p.reload();
  await p.getByText("Day 81 · Normalize log lines", { exact: true }).waitFor();
  await linux();
  for (const [title, expected] of [
    ["Stats", "42"],
    ["Idea", "Orbit"],
  ]) {
    await app(title);
    assert.match(await p.innerText("#" + title + " pre"), /Only run/);
    await click("#" + title, "Run in Linux");
    await p
      .locator("#" + title + " pre")
      .getByText(/Exit 0/)
      .waitFor();
    assert.equal(
      await p.innerText("#" + title + " pre"),
      expected + "\n\nExit 0",
    );
    await close(title);
  }
  await app("Portfolio");
  await p.frameLocator("#Portfolio iframe").getByText("My work").waitFor();
  await close("Portfolio");
  await app("Launcher");
  await p.fill("aside input", "reader");
  await p.press("aside input", "Enter");
  await p.waitForSelector("#Browser");
  await close("Browser");
  await app("Store");
  await click("#Store", "Add app");
  for (let i = 0; i < 4; i++)
    await p.locator(".my-apps .entry").first().getByText("Remove").click();
  assert.equal(await p.locator("nav [title=Stats]").count(), 0);
  assert.deepEqual(errors, []);
  console.log(
    "Reboot, launcher, Python and shell execution, sandboxed HTML and removal passed",
  );
} catch (e) {
  console.log("Errors", errors, await p.innerText("#status"));
  await p.screenshot({ path: "cache/path-error.png" });
  throw e;
} finally {
  await browser.close();
}
