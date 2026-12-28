import { validateRelease, defaults } from "./download/releases.mjs";
import assert from "node:assert/strict";
import { chromium, firefox, webkit } from "playwright-core";
import { preview } from "vite";
import { resolve } from "node:path";
import { mkdir } from "node:fs/promises";

assert.deepEqual(validateRelease(defaults), defaults);
for (const url of [
  "https://evil.invalid/orbit.zip",
  defaults.url + "#",
  "javascript:alert(1)",
]) {
  assert.throws(() => validateRelease({ ...defaults, url }));
}
const server = await preview({
  configFile: false,
  root: resolve("download"),
  build: { outDir: resolve("dist/download") },
  preview: { host: "127.0.0.1", port: 0 },
});
const url = server.resolvedUrls.local[0];
const demo = process.argv.includes("--demo");
try {
  if (demo) await mkdir("cache", { recursive: true });
  for (const engine of demo ? [chromium] : [chromium, firefox, webkit]) {
    const browser = await engine.launch(
      engine === chromium ? { channel: "msedge" } : {},
    );
    try {
      const viewport = { width: 1440, height: 900 };
      const p = await browser.newPage({
        viewport,
        reducedMotion: demo ? "no-preference" : "reduce",
        recordVideo: demo ? { dir: "cache", size: viewport } : undefined,
      });
      const pause = async (ms = 1200) => {
        if (demo) await p.waitForTimeout(ms);
      };
      const click = async (title) => {
        await p.locator('[title="' + title + '"]:visible').click();
        await pause();
      };
      p.setDefaultTimeout(8000);
      const errors = [];
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("response", (r) => {
        if (!r.ok() && r.status() !== 304) errors.push(r.url());
      });
      p.on("request", (r) => {
        if (
          !r.url().startsWith(url + "assets/") &&
          r.url() !== url &&
          !r.url().startsWith("data:")
        )
          errors.push("Unexpected request " + r.url());
      });
      await p.addInitScript(() => localStorage.setItem("vira", "existing"));
      await p.goto(url);
      await p.waitForSelector(".demo-bar");
      if (await p.locator('[data-google]').getAttribute('hidden') !== null)
        assert.equal(await p.locator('[data-google]').isVisible(), false);
      for (const id of ["features", "start-here", "faq", "feedback"])
        assert.equal(await p.locator('#'+id).isVisible(), true, id);
      for (const id of ["sizing", "install", "guide", "architecture", "developers"])
        assert.equal(await p.locator('#'+id).count(), 0, id);
      assert.equal(await p.evaluate(() => document.querySelector("main").lastElementChild.id), "faq");
      await pause(2100);
      if (!demo) {
        for (const width of [320, 390, 768, 1024, 1440]) {
          await p.setViewportSize({ width, height: width < 800 ? 720 : 900 });
          const dims = await p.evaluate(() => [
            document.documentElement.scrollWidth,
            innerWidth,
          ]);
          assert.equal(...dims);
          await p.click("#customize");
          await click("Dark");
          await click("Light");
          await click("Close window");
        }
      }
      await p.click("#customize");
      await pause();
      await click("Dark");
      await click("Fjord");
      const mode = () => p.locator(".demo").getAttribute("data-mode");
      assert.equal(await mode(), "Dark");
      await p.getByLabel("12-hour clock").check();
      await p.getByLabel("Show Nora").uncheck();
      assert.equal(await p.locator(".nora").isVisible(), false);
      await click("Close window");
      assert.equal(await p.locator("#faq").isVisible(), true);
      await p.locator("#faq summary").first().click();
      assert.match(await p.locator("#faq details").first().innerText(), /does not partition/i);
      assert.equal(await p.locator(".cta[href='./room.html']").count(), 1);
      assert.equal(await p.getByRole("link",{name:"Try the preview"}).getAttribute("href"), "./preview.html#preview");
      await click("Expand preview");
      await p.waitForSelector("dialog[open]");
      await pause();
      await click("Settings");
      await click("Tide");
      await click("Aurora");
      await p.getByLabel("Show Nora").check();
      await click("Close window");
      await click("Meet Nora");
      await click("Take a note");
      await p
        .getByLabel("Preview note")
        .pressSequentially("Today I’ll build my first shell.", {
          delay: demo ? 50 : 0,
        });
      await pause();
      await click("Focus");
      await click("5 min");
      await click("Start");
      await p.waitForFunction(() =>
        document.querySelector(".dial strong").textContent.startsWith("04:"),
      );
      await click("Pause");
      await click("Notes");
      assert.match(await p.getByLabel("Preview note").inputValue(), /shell/);
      await click("My day");
      await p.getByLabel("New preview task").fill("Practice Linux");
      await p.getByRole("button", { name: "Add task" }).click();
      await p.getByLabel("Practice Linux").check();
      await click("Focus");
      await click("Start");
      await click("My day");
      await click("View session chart");
      assert.equal(await p.getByLabel("Completed tasks").getAttribute("value"), "1");
      assert.equal(await p.getByLabel("Tasks remaining").getAttribute("value"), "0");
      assert.match(await p.locator(".demo-chart").innerText(), /1 of 1/);
      const initialElapsed = await p.getByLabel("Current timer elapsed").evaluate(el => el.value);
      await p.waitForFunction(value => document.querySelector('[data-timer-progress]').value > value, initialElapsed);
      await click("Study room");
      await p.getByLabel("Preview study goal").fill("Learn Python");
      await click("Sunrise");
      assert.equal(await p.locator(".demo-room").getAttribute("data-scene"), "Sunrise");
      assert.match(await p.locator(".demo-room").innerText(), /Learn Python/);
      await click("Walk in 3D");
      const roomCanvas = p.locator(".demo .room-walk canvas");
      await roomCanvas.waitFor();
      assert.equal(await roomCanvas.evaluate(c => Boolean(c.getContext("webgl"))), true);
      const beforeWalk = await p.locator(".demo .walk-status").innerText();
      await click("Forward");
      assert.notEqual(await p.locator(".demo .walk-status").innerText(), beforeWalk);
      await click("Back to study room");
      await click("Academy");
      assert.match(await p.locator(".demo-example").innerText(), /pwd/);
      await click("Write a note");
      assert.match(await p.getByLabel("Preview note").inputValue(), /shell/);
      await p.click("#reset");
      assert.equal(await mode(), "Light");
      await click("Notes");
      assert.equal(await p.getByLabel("Preview note").inputValue(), "");
      await click("My day");
      assert.equal(await p.getByLabel("Practice Linux").count(), 0);
      await p.keyboard.press("Escape");
      await p.waitForSelector(".demo-panel", { state: "hidden" });
      await p.keyboard.press("Escape");
      await p.waitForSelector("dialog", { state: "hidden" });
      assert.deepEqual(await p.evaluate(() => ({ ...localStorage })), {
        vira: "existing",
      });
      if(!demo){
        await p.locator('#feedback').scrollIntoViewIfNeeded();
        await p.selectOption("#feedback [name=rating]","4");
        await p.fill("#feedback [name=experience]","Testing <em>offline</em> notes");
        await p.fill("#feedback [name=suggestion]","Add shortcuts & examples");
        await p.click("#feedback button");
        const review=new URL(await p.getAttribute("[data-review]","href"));
        assert.equal(review.origin,"https://github.com");
        assert.ok(review.searchParams.get("body").includes("shortcuts & examples"));
        assert.equal(await p.locator("#feedback output em").count(),0);
        await p.fill("#feedback [name=suggestion]","Something else");
        assert.equal(await p.locator("[data-review]").isVisible(),false);
      }
      await p.click('footer a:not(.skip)[href="#top"]');
      await pause(1700);
      assert.deepEqual(errors, []);
      if (!demo) {
        const separate = await browser.newPage();
        for (const [name, visible, hidden] of [
          ["setup", "#pc-setup", "#requirements"],
          ["requirements", "#requirements", "#pc-setup"],
          ["preview", ".showcase", "#requirements"],
          ["developers", "#architecture", "#pc-setup"],
        ]) {
          await separate.goto(url + name + ".html");
          assert.equal(await separate.locator(visible).isVisible(), true, name);
          assert.equal(await separate.locator(hidden).isVisible(), false, name);
          assert.equal(await separate.locator('nav [aria-current="page"]').count(), 1);
        }
        await separate.goto(url + "developers.html");
        assert.equal(await separate.locator('#feedback').isVisible(), false);
        await separate.goto(url + "setup.html");
        for (const [gb, ram] of [[4,512],[16,2048],[8,1024]]){
          await separate.click('[data-gb="'+gb+'"]');
          assert.equal(await separate.innerText("#suggested"),ram+" MiB");
          assert.equal(await separate.locator(".allocation-bar").getAttribute("aria-label"),`Guest ${ram/1024} GiB of ${gb} GiB`);
        }
        await separate.click('[data-setup="phone"]');
        assert.equal(await separate.locator('#phone-setup').isVisible(),true);
        await separate.click('[data-setup="pc"]');
        assert.equal(await separate.locator('#pc-setup').isVisible(),true);
        assert.equal(await separate.getByRole("link",{name:"Download Orbit for Windows"}).getAttribute("href"),"https://github.com/priyanshubishtme/orbit/releases/download/orbit-desktop-1.1.0/OrbitSetup.exe");
        assert.equal(await separate.getByRole("link",{name:"Download desktop bundle"}).getAttribute("href"),"https://github.com/priyanshubishtme/orbit/releases/download/orbit-desktop-1.1.0/Orbit.msixbundle");
        assert.equal(await separate.locator('a[href*="signed-test.msixbundle"]').count(),0);
        assert.equal(await separate.getByRole("link", { name: "Download Windows kit" }).getAttribute("href"), "https://priyanshubishtme.github.io/orbit/Orbit-Windows-Source.zip");
        assert.equal(await separate.locator('[data-download]').getAttribute('href'),defaults.url);
        assert.equal(await separate.locator("#sizing").isVisible(), true);
        await separate.goto(url + "requirements.html");
        assert.equal(await separate.locator("#sizing").isVisible(), false);
        await separate.goto(url + "preview.html#preview");
        assert.equal(await separate.locator("#preview").isVisible(), true);
        for (const [id, path] of [["linux","setup"],["nora","setup"],["developers","developers"],["requirements","requirements"]]) {
          await separate.goto(url+"#"+id);
          await separate.waitForURL(url+path+".html#"+id);
          assert.equal(await separate.locator("#"+id).isVisible(),true);
        }
        await separate.close();
      }
      const video = p.video();
      await p.close();
      if (video) {
        await video.saveAs("cache/Orbit-demo.webm");
        await video.delete();
      }
      console.log(
        engine.name(),
        "download page, preview, reset, anchors and isolation passed",
      );
    } finally {
      await browser.close();
    }
  }
} finally {
  await server.close();
}
