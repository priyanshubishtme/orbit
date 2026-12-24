import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: process.env.CHANNEL || "msedge" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(160000);
  p.on("pageerror", (e) => console.log("Page error", e.message));
  p.on("websocket", (ws) =>
    ws.on("socketerror", (e) => console.log("Socket error", e)),
  );
  await p.addInitScript(() => {
    if (!localStorage.vira)
      localStorage.vira = JSON.stringify({
        engine: "Server",
        network: true,
        ram: 1024,
      });
  });
  const start = async () => {
    await p.waitForFunction(() =>
      /Linux online|unavailable|Linux stopped/.test(
        document.getElementById("status")?.textContent,
      ),
    );
    assert.equal(await p.innerText("#status"), "Linux online");
    console.log("Boot complete");
    await p.click("nav [title=Store]");
  };
  const row = (name) =>
    p.locator("#Store .entry").filter({ hasText: name + " · " });
  await p.goto(process.env.URL || "http://127.0.0.1:4180");
  await start();
  for (const name of ["tree", "curl", "jq", "links", "nano", "sqlite"]) {
    const r = row(name);
    await r.getByText("Download").click();
    await r.locator('pre,button:text-is("Uninstall")').first().waitFor();
    assert.equal(await r.locator("pre").count(), 0, await r.innerText());
    console.log(name, "installed");
    if (name !== "tree") {
      await r.getByText("Uninstall").click();
      await r.getByText("Download").waitFor();
    }
  }
  await p.reload();
  await start();
  await row("tree").getByText("Uninstall").waitFor();
  await p.click("nav [title=Terminal]");
  await p.click("#Terminal .xterm");
  await p.keyboard.type("tree --version > version.txt");
  await p.keyboard.press("Enter");
  await p.waitForTimeout(2000);
  await p.click("nav [title=Files]");
  await p.getByText("version.txt", { exact: true }).click();
  await p.waitForFunction(() =>
    document.querySelector("#Editor textarea")?.value.includes("tree v"),
  );
  console.log("Network reboot restored the selected package");
} finally {
  await b.close();
}
