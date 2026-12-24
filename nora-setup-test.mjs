import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
try {
  const page = await browser.newPage();
  page.on("pageerror",e=>console.log(e.message));
  page.setDefaultTimeout(20000);
  let busy = false,
    available = false,
    stop = false;
  await page.route("**/assistant", (route) => {
    const { action } = route.request().postDataJSON();
    if (action === "installModel") busy = true;
    if (action === "stopModel") {
      busy = false;
      stop = true;
    }
    return route.fulfill({
      json: {
        available,
        busy,
        received: 5000000,
        size: 491400032,
        jobs: [],
        phase: busy ? "Downloading" : "idle",
        error: stop ? "Download stopped." : "",
      },
    });
  });
  await page.route("**/harness", (route) =>
    route.fulfill({ contentType: "text/html", body: "<main></main>" }),
  );
  const module = await readFile("tutor.js","utf8");
  await page.route("**/tutor.js",route=>route.fulfill({contentType:"text/javascript",body:module}));
  await page.goto("http://127.0.0.1/harness");
  await page.evaluate(async () => {
    const { tutor } = await import("/tutor.js");
    function el(parent, tag, text) {
      const node = document.createElement(tag);
      if (text) node.textContent = text;
      parent.append(node);
      return node;
    }
    function btn(parent, title, fn) {
      const b = el(parent, "button", title);
      b.onclick = fn;
      return b;
    }
    const p = document.querySelector("main");
    void tutor(p, { el, btn, form: el(p, "form"), response: el(p, "div") });
  });
  await page.getByText("Install local AI").click();
  await page.getByText("Downloading · 5 / 491 MB").waitFor();
  await page.getByText("Cancel download").click();
  await page.getByText("Download stopped.").waitFor();
  await page.getByText("Install local AI").click();
  await page.getByText("Cancel download").waitFor();
  available = true;
  busy = false;
  await page.getByText("Generate locally").waitFor();
  assert.equal(await page.locator("progress").count(), 0);
  console.log(
    "Nora setup dialog, progress, cancel, retry and activation passed",
  );
} finally {
  await browser.close();
}
