import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";

async function port() {
  const server = createServer().listen(0, "127.0.0.1");
  await once(server, "listening");
  const value = server.address().port;
  await new Promise((resolve) => server.close(resolve));
  return value;
}
const workspace = await port(),
  sites = await port();
const child = spawn("cache/desktop/OrbitTest.exe", [], {
  env: {
    ...process.env,
    ORBIT_TEST_Workspace: String(workspace),
    ORBIT_TEST_Sites: String(sites),
  },
});
const exited = once(child, "exit");
async function until(fn, timeout = 25000) {
  const start = Date.now();
  while (Date.now() - start < timeout) {
    try {
      const value = await fn();
      if (value) return value;
    } catch {}
    await wait(150);
  }
  throw Error("Timed out waiting for the Windows browser");
}
async function connect(value) {
  const url = "http://127.0.0.1:" + value;
  await until(() =>
    fetch(url + "/json/version")
      .then((r) => r.ok)
      .catch(() => false),
  );
  return chromium.connectOverCDP(url);
}
try {
  const shell = await connect(workspace);
  const p = await until(() => shell.contexts()[0]?.pages()[0]);
  p.setDefaultTimeout(25000);
  await p.waitForSelector("body[data-desktop]");
  assert.equal(await p.evaluate(() => window.orbitFocusPolicy), true);
  await p.click('nav [title="Me"]');
  await p.getByLabel("Website allowed during Focus").fill("http://example.org");
  await p.getByRole("button", { name: "Add website", exact: true }).click();
  await p.getByText("Enter a public HTTPS website host.").waitFor();
  await p
    .getByLabel("Website allowed during Focus")
    .fill("https://example.org/lesson");
  await p.getByRole("button", { name: "Add website", exact: true }).click();
  await p.getByLabel("Remove example.org from Focus websites").waitFor();
  await p.locator("#Me").screenshot({ path: "cache/focus-sites.png" });
  await p
    .getByRole("button", { name: "Start focus · minutes", exact: true })
    .click();
  assert.equal(
    await p.getByLabel("Remove example.org from Focus websites").isDisabled(),
    true,
  );
  await p.click('nav [title="Browser"]');
  const root = p.locator("#Browser");
  const address = root.getByLabel("Website or search");
  await address.fill("https://example.org/");
  await address.press("Enter");
  let websites = await connect(sites);
  const site = await until(() =>
    websites
      .contexts()
      .flatMap((c) => c.pages())
      .find((page) => page.url().startsWith("https://example.org")),
  );
  await site.locator("body").waitFor();
  await address.fill("https://example.com/");
  await address.press("Enter");
  await p.getByText("This website is not in your Focus list.").waitFor();
  assert.ok(site.url().startsWith("https://example.org"));
  // A page-originated top-level navigation must be rejected by WebView2 too.
  await site.evaluate(() => {
    window.location.href = "https://example.com/";
  });
  await wait(1000);
  assert.ok(site.url().startsWith("https://example.org"));
  await site.evaluate(() => {
    const link = document.createElement("a");
    link.id = "orbit-popup-test";
    link.href = "https://example.com/";
    link.target = "_blank";
    link.textContent = "Open blocked site";
    document.body.append(link);
  });
  await site.locator("#orbit-popup-test").click();
  await wait(500);
  assert.equal(
    websites
      .contexts()
      .flatMap((c) => c.pages())
      .some((page) => page.url().startsWith("https://example.com")),
    false,
  );
  // A reload must restore the saved policy before reopening a website.
  await p.reload();
  await p.waitForSelector("body[data-desktop]");
  await p.click('nav [title="Browser"]');
  const restoredAddress = p.locator("#Browser").getByLabel("Website or search");
  await restoredAddress.fill("https://example.org/");
  await restoredAddress.press("Enter");
  try {
    await until(async () => {
      if (!websites.isConnected()) websites = await connect(sites);
      return websites
        .contexts()
        .flatMap((c) => c.pages())
        .some((page) => page.url().startsWith("https://example.org"));
    }, 40000);
  } catch (error) {
    console.error(
      "Reload state",
      await p.locator("#Browser").innerText(),
      "toast",
      await p.locator("#toast").innerText(),
      "cdp",
      websites.isConnected(),
      websites
        .contexts()
        .flatMap((c) => c.pages())
        .map((page) => page.url()),
    );
    throw error;
  }
  await restoredAddress.fill("https://example.com/");
  await restoredAddress.press("Enter");
  await p.getByText("This website is not in your Focus list.").waitFor();
  await p.click('nav [title="Me"]');
  p.once("dialog", (dialog) => dialog.accept());
  await p
    .locator("#Me")
    .getByRole("button", { name: "End focus", exact: true })
    .click();
  await p.click('nav [title="Browser"]');
  await restoredAddress.fill("https://example.com/");
  await restoredAddress.press("Enter");
  await until(() =>
    websites
      .contexts()
      .flatMap((c) => c.pages())
      .some((page) => page.url().startsWith("https://example.com")),
  );
  console.log(
    "Focus website list blocked typed and page-originated navigation, then restored ordinary browsing",
  );
} finally {
  if (child.exitCode === null) child.kill();
  await exited;
}
