import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  const p = await b.newPage({
    viewport: { width: 1450, height: 930 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("requestfailed", (r) => {
    if (r.resourceType() === "document")
      console.log(new URL(r.url()).host, r.failure().errorText);
  });
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(23000);
  await p.goto(process.env.URL || "http://localhost:4173/");
  await p.click("nav [title=Browser]");
  const root = p.locator("#Browser");
  const address = root.getByLabel("Website or search");
  const submit = async (input) => {
    await address.fill(input);
    await address.press("Enter");
  };
  const click = (name) =>
    root.getByRole("button", { name, exact: true }).click();
  await p.screenshot({ path: "cache/web-home.png" });
  await submit("Linux");
  await root
    .locator(".web-home")
    .getByRole("button", { name: "Linux", exact: true })
    .click();
  const doc = root.frameLocator(".web-surface:not([hidden]) iframe");
  await doc
    .locator("body")
    .getByText(/Linux/)
    .first()
    .waitFor({ state: "attached" });
  await click("Bookmark");
  await root.getByText(/en.wikipedia.org\/wiki\/Linux/).waitFor();
  await click("New tab");
  await submit("https://docs.python.org/3/");
  await doc
    .locator("body")
    .getByText(/Python/)
    .first()
    .waitFor({ state: "attached" });
  await p.screenshot({ path: "cache/web-docs.png" });
  await click("Take notes");
  assert.match(await p.inputValue("#Notes textarea"), /docs.python.org/);
  await p.click("#Notes [title=Close]");
  await click("Back");
  await click("Forward");
  assert.equal(await address.inputValue(), "https://docs.python.org/3/");
  await root.getByRole("button", { name: "Close tab" }).last().click();
  await submit("javascript:alert('bad')");
  await p.getByText("Use an HTTPS address").waitFor();
  await submit("https://youtu.be/sWbUDq4S6Y8");
  await p.locator("#Player iframe").waitFor();
  console.log(
    "Live Wikipedia search, embedded articles, tabs, bookmarks, navigation and source notes passed",
  );
  const f = p.frameLocator("#Player iframe");
  const video = f.locator("video").first();
  await video.evaluate((v) => (v.muted = true));
  await f
    .locator("body")
    .getByText(/Introduction to Linux/)
    .first()
    .waitFor({ state: "attached" });
  await p.locator("#Player iframe").click();
  const end = Date.now() + 25000;
  while (
    Date.now() < end &&
    !(await video.evaluate((v) => v.currentTime > 1 && !v.paused))
  )
    await p.waitForTimeout(300);
  if (!(await video.evaluate((v) => v.currentTime > 1 && !v.paused))) {
    console.log((await f.locator("body").innerText()).slice(0, 320));
    await p.screenshot({ path: "cache/video-error.png" });
  }
  assert.ok(await video.evaluate((v) => v.currentTime > 1 && !v.paused));
  console.log("Live YouTube playback advanced");
  await p.click("#Player [title=Minimize]");
  await p.waitForFunction(
    () =>
      document.querySelector("#Player iframe").getAttribute("src") ===
      "about:blank",
  );
  assert.deepEqual(errors, []);
} finally {
  await b.close();
}
