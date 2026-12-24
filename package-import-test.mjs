import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { readFile } from "node:fs/promises";
import { readSelection } from "./package-names.js";

assert.deepEqual(readSelection("tree\njq, tree"), ["tree", "jq"]);
assert.throws(() => readSelection("tree && xterm"));
assert.throws(() => readSelection("../private"));
const catalog = JSON.parse(await readFile("cache/server/catalog.json", "utf8"));
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(160000);
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  await p.addInitScript(() => {
    localStorage.vira ??= JSON.stringify({
      engine: "Server",
      ram: 1024,
      network: true,
    });
  });
  await p.goto(process.env.URL);
  await p.getByText("Linux online", { exact: true }).waitFor();
  await p.click("nav [title=Display]");
  await p.click("#Display .apk-import summary");
  const file = p.locator("#Display .apk-import input");
  async function send(name, buffer, expect) {
    await file.setInputFiles({
      name,
      mimeType: "application/octet-stream",
      buffer,
    });
    await p.locator("#Display .apk-review .primary").click();
    await p
      .locator("#Display .apk-import output")
      .filter({ hasText: /Installed \d+ of/ })
      .waitFor();
    const message = await p.locator("#Display .apk-import output").innerText();
    console.log(
      name,
      message,
      (await p.locator("#Display .entry pre").allTextContents())
        .join(" ")
        .slice(-400),
    );
    assert.match(message, expect);
  }
  await send("xeyes-1.0-r0.apk", Buffer.from("not an archive"), /Installed 0/);
  const [name, , version, , repo] = catalog.find((r) => r[0] === "xeyes");
  const filename = name + "-" + version + ".apk";
  const res = await fetch(
    "https://dl-cdn.alpinelinux.org/alpine/v3.25/" +
      repo +
      "/x86_64/" +
      filename,
  );
  assert.ok(res.ok);
  await send(filename, Buffer.from(await res.arrayBuffer()), /Installed 1/);
  await p
    .locator("#Display .entry")
    .getByText("Open in X11", { exact: true })
    .click();
  await p.locator("#Display canvas[data-rendered]").waitFor();
  p.once("dialog", (d) => d.accept());
  await p.getByText("End session", { exact: true }).click();
  await p.getByText("Uninstall", { exact: true }).click();
  await p
    .locator("#Display .entry")
    .filter({ hasText: "xeyes" })
    .waitFor({ state: "detached" });
  await send("apps.txt", Buffer.from("tree\njq\n"), /Installed 2/);
  const dl = p.waitForEvent("download");
  await p.getByText("Export list", { exact: true }).click();
  assert.equal(await readFile(await (await dl).path(), "utf8"), "jq\ntree\n");
  assert.deepEqual(errors, []);
  console.log(
    "Refused unsigned APK, imported a signed X11 app, opened and removed it, installed and exported two packages",
  );
} finally {
  await b.close();
}
