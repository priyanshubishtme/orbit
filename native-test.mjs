import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import assert from "node:assert/strict";
import { setTimeout as wait } from "node:timers/promises";
async function port() {
  const s = createServer();
  await new Promise((resolve) => s.listen(0, "127.0.0.1", resolve));
  const { port } = s.address();
  await new Promise((resolve) => s.close(resolve));
  return port;
}
const wsport = await port(),
  sitesport = await port();
const child = spawn("cache/desktop/OrbitTest.exe", [], {
  env: {
    ...process.env,
    ORBIT_TEST_Workspace: String(wsport),
    ORBIT_TEST_Sites: String(sitesport),
  },
});
const exited = new Promise((resolve) => child.once("exit", resolve));
async function until(fn, ms = 20000) {
  const start = Date.now();
  while (Date.now() - start < ms) {
    const v = await fn();
    if (v) return v;
    await wait(200);
  }
  throw Error("Timed out waiting for " + String(fn));
}
async function connect(n) {
  const url = "http://127.0.0.1:" + n;
  await until(() =>
    fetch(url + "/json/version")
      .then((r) => r.ok)
      .catch(() => false),
  );
  return chromium.connectOverCDP(url);
}
let p;
try {
  const shell = await connect(wsport);
  p = await until(() => shell.contexts()[0]?.pages()[0]);
  p.setDefaultTimeout(12000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.waitForSelector("body[data-desktop]");
  console.log("Orbit desktop launched", await p.innerText("#status"));
  await p.getByLabel("Windowed desktop · F11").click();
  await p.getByLabel("Full screen desktop · F11").click();
  await p.getByLabel("Windowed desktop · F11").waitFor();
  console.log("Desktop full screen and restore passed");
  p.on("websocket", (socket) =>
    socket.on("socketerror", (e) => console.log("Test socket error", e)),
  );
  const app = (name) => p.click("nav [title=" + name + "]");
  await app("Store");
  await p
    .locator("#Store")
    .getByRole("button", { name: "Android", exact: true })
    .click();
  await p.waitForFunction(() =>
    /tools connected|tools not found/.test(
      document.querySelector(".phone-status")?.textContent,
    ),
  );
  console.log("Android bridge", await p.innerText(".phone-status"));
  await p.locator(".phone-store").getByText("Done", { exact: true }).click();
  await p.click("#Store [title=Close]");
  await p.click(".summon");
  await p.locator(".nori-welcome").waitFor();
  await p.getByRole("button", { name: "Set my goals", exact: true }).waitFor();
  await p.keyboard.press("Alt+o");
  await p.locator("#Assistant").waitFor({ state: "hidden" });
  await app("Browser");
  const root = p.locator("#Browser");
  await root.getByLabel("Search with YouTube").click();
  assert.match(
    await root
      .getByLabel("Search the web", { exact: true })
      .getAttribute("placeholder"),
    /YouTube/,
  );
  await root.getByLabel("Search with Google").click();
  await p.screenshot({ path: "cache/browser-home.png" });
  await p.evaluate(() =>
    window.chrome.webview.addEventListener("message", ({ data }) => {
      if (data.op === "downloadDialog") window.downloadsShown = data.shown;
    }),
  );
  await root.getByRole("button", { name: "Downloads", exact: true }).click();
  await p.waitForFunction(() => window.downloadsShown === true);
  await root.getByRole("button", { name: "Downloads", exact: true }).click();
  await p.waitForFunction(() => window.downloadsShown === false);
  console.log("Download manager opened and closed");
  const address = root.getByLabel("Website or search");
  const navigate = async (url) => {
    await address.fill(url);
    await address.press("Enter");
  };
  await navigate("https://developer.mozilla.org/en-US/");
  const sites = await connect(sitesport);
  const pages = () => sites.contexts().flatMap((c) => c.pages());
  const first = await until(() =>
    pages().find((page) => page.url().includes("developer.mozilla.org")),
  );
  await first.locator("body").waitFor({ timeout: 20000 });
  await root.getByRole("button", { name: "Full screen", exact: true }).click();
  await p.waitForSelector("#Browser.immersive");
  await root.getByText("Exit full screen", { exact: true }).click();
  await p.waitForSelector("#Browser.immersive", { state: "detached" });
  console.log("Native page", await first.title(), first.url());
  assert.equal(await first.evaluate(() => Boolean(window.orbitDesktop)), false);
  await root.getByRole("button", { name: "New tab" }).click();
  await navigate("https://www.youtube.com/watch?v=sWbUDq4S6Y8");
  const yt = await until(() =>
    pages().find((page) => page.url().includes("youtube.com/watch")),
  );
  await yt.locator("video").first().waitFor({ timeout: 25000 });
  const video = yt.locator("video").first();
  await video.evaluate((v) => {
    v.muted = true;
  });
  await yt.locator("body").press("k");
  await wait(1500);
  if (await video.evaluate((v) => v.paused))
    await yt.locator("body").press("k");
  await until(
    () => video.evaluate((v) => !v.paused && v.currentTime > 1),
    25000,
  );
  console.log("YouTube advanced in the desktop website tab");
  await until(() =>
    root.locator(".panel").evaluate((p) => p.engaged(Date.now())),
  );
  console.log(
    "Foreground native tab reported activity without exposing page text",
  );
  assert.equal(await root.getByTitle("Close tab").count(), 2);
  const assistant = async () => {
    if (!(await p.locator("#Assistant.active:visible").count()))
      await app("Assistant");
    return p.getByLabel("Question", { exact: true });
  };
  const run = async (text) => {
    const q = await assistant();
    await q.fill(text);
    await p.getByText("Run action", { exact: true }).waitFor();
    await q.press("Enter");
  };
  // A preload player must not intercept commands for the visible video.
  await yt.evaluate(() =>
    document.body.prepend(document.createElement("audio")),
  );
  await run("Stop the video for a moment please");
  await until(() => video.evaluate((v) => v.paused));
  await run("Resume video");
  await until(() => video.evaluate((v) => !v.paused));
  await run("Mute tab");
  await root.getByText("Unmute", { exact: true }).waitFor();
  await run("List tabs");
  await p.locator(".action-result").filter({ hasText: /MDN/ }).waitFor();
  await run("switch to tab 1");
  await until(async () =>
    (await address.inputValue()).includes("developer.mozilla.org"),
  );
  await root.getByText("Ask Orbit", { exact: true }).click();
  await p.waitForSelector("#Assistant[data-snap=right]");
  await run("Find on page JavaScript");
  await p.getByText(/match(es)? on page/).waitFor();
  await run("Close find");
  await run("bookmark this page");
  await run("split browser with notes");
  await p.waitForSelector("#Browser[data-snap=left]");
  await p.waitForSelector("#Notes[data-snap=right]");
  await run("maximize Browser");
  await p.waitForSelector("#Browser.full");
  await run("Minimize Browser");
  await root.waitFor({ state: "hidden" });
  await run("Restore Browser");
  await root.waitFor();
  console.log(
    "Playback, mute, tab selection, favorites and app controls passed",
  );
  await run("Search YouTube for python classes");
  await until(() =>
    pages().find((page) =>
      page.url().includes("youtube.com/results?search_query=python%20classes"),
    ),
  );
  const q = await assistant();
  await q.fill("I need my files");
  await p.getByText("Plan with local AI", { exact: true }).click();
  const suggestion = p.getByText("Run · Open Files", { exact: true });
  await suggestion.waitFor({ timeout: 65000 });
  assert.equal(await p.locator("#Files").count(), 0);
  await suggestion.click();
  await p.waitForSelector("#Files");
  console.log("Local AI proposed Files and opened it after review");
  await p.waitForFunction(
    () =>
      /online|disconnected|unavailable|stopped/.test(
        document.querySelector("#status").textContent,
      ),
    null,
    { timeout: 95000 },
  );
  assert.equal(await p.innerText("#status"), "Linux online");
  await run("Check RAM");
  await p
    .locator(".action-result")
    .filter({ hasText: "MiB available" })
    .waitFor();
  await run("switch to tab 1");
  await first.evaluate(() => {
    const a = document.createElement("a");
    a.href = "https://docs.python.org/3/";
    a.textContent = "Open Python docs";
    a.target = "_blank";
    a.id = "test-nav";
    a.style =
      "position:fixed;top:40px;left:12px;z-index:2147483647;background:white";
    document.body.append(a);
  });
  await first.locator("#test-nav").click({ timeout: 5000 });
  await until(() =>
    pages().find((page) => page.url().includes("docs.python.org/3")),
  );
  assert.equal(await root.getByTitle("Close tab").count(), 4);
  assert.equal(shell.contexts()[0].pages().length, 1);
  await navigate("https://en.wikipedia.org/wiki/Linux");
  await until(() => pages().find((page) => page.url().includes("/wiki/Linux")));
  await run("Go back");
  await until(async () =>
    (await address.inputValue()).includes("docs.python.org/3"),
  );
  await run("Go forward");
  await until(async () => (await address.inputValue()).includes("/wiki/Linux"));
  console.log("Native history, page search and side-by-side assistant passed");
  await run("maximize Browser");
  await root.getByTitle("New tab").click();
  const field = root.getByLabel("Search the web", { exact: true });
  await field.fill("public Python tutorial");
  await field.press("Enter");
  const google = await until(() =>
    pages().find(
      (tab) =>
        tab.url().includes("google.com/search?") &&
        new URL(tab.url()).searchParams.get("q") === "public Python tutorial",
    ),
  );
  await google.locator("body").waitFor();
  console.log("Google search reached native tab", await google.title());
  await root.getByTitle("New tab").click();
  await root.getByRole("button", { name: "Master.dev", exact: true }).click();
  const master = await until(() =>
    pages().find((tab) => tab.url().includes("master.dev/")),
  );
  await master.locator("body").waitFor();
  await root.getByRole("button", { name: "Full screen", exact: true }).click();
  await p.waitForSelector("#Browser.immersive");
  await root.getByText("Exit full screen", { exact: true }).click();
  console.log("Master.dev full screen", await master.title());
  await root.getByTitle("New tab").click();
  await root.getByRole("button", { name: "DataCamp", exact: true }).click();
  const dataCamp = await until(() =>
    pages().find((tab) => tab.url().includes("datacamp.com/")),
  );
  await dataCamp.locator("body").waitFor();
  console.log("DataCamp navigation", await dataCamp.title());
  await root.getByText("Read later", { exact: true }).click();
  await root.getByTitle("New tab").click();
  const shelf = root.locator(".reading-shelf");
  await shelf
    .getByText(/datacamp\.com/i)
    .first()
    .waitFor();
  await shelf.getByTitle("Mark read", { exact: true }).click();
  await shelf.getByText("0 left", { exact: true }).waitFor();
  await shelf.getByTitle("Mark unread", { exact: true }).click();
  await shelf.getByText("1 left", { exact: true }).waitFor();
  await shelf.getByTitle("Remove from reading list").click();
  await shelf.getByText(/Choose Read later/).waitFor();
  console.log("Native reading list, progress and removal passed");
  await app("Launcher");
  await p.fill("aside input", "youtube");
  await p.press("aside input", "Enter");
  await until(() =>
    pages().find((page) => page.url() === "https://www.youtube.com/"),
  );
  await run("Minimize Browser");
  await root.waitFor({ state: "hidden" });
  await run("Focus 5 min");
  await root.waitFor({ state: "detached" });
  await until(() => pages().every((page) => !page.url().startsWith("https:")));
  console.log("Linux RAM, in-app popup handling and focus teardown passed");
  assert.deepEqual(errors, []);
} catch (e) {
  if (p) {
    console.log(
      await p.title(),
      await p.innerText("#status"),
      await p
        .locator("body")
        .innerText()
        .then((t) => t.slice(-500))
        .catch(() => ""),
    );
    await p.screenshot({ path: "cache/native-error.png" }).catch(() => {});
  }
  throw e;
} finally {
  if (child.exitCode === null) child.kill();
  await exited;
}
