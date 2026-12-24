import { chromium, firefox, webkit } from "playwright-core";
import assert from "node:assert/strict";
for (const engine of [chromium, firefox, webkit]) {
  const b = await engine.launch();
  try {
    const ctx = await b.newContext();
    const p = await ctx.newPage();
    p.setDefaultTimeout(20000);
    await p.goto(process.env.URL || "http://localhost:4173");
    await p.waitForSelector(".clock");
    const app = (n) => p.click('nav [title="' + n + '"]');
    await app("Editor");
    await p.fill(
      "#Editor textarea",
      '<h1>Orbit lab</h1><script>document.body.textContent="unexpected"</script>',
    );
    await p.click("#Editor summary");
    await p
      .frameLocator("#Editor iframe")
      .getByText("Orbit lab", { exact: true })
      .waitFor();
    await app("Academy");
    await p
      .getByRole("button", { name: "Day 3", exact: false })
      .first()
      .click();
    await p.keyboard.press("Alt+F6");
    assert.equal(
      await p.locator(".window.active").getAttribute("id"),
      "Editor",
    );
    const other = await ctx.newPage();
    await other.goto(p.url());
    await other.getByText(/Orbit is open in another tab/).waitFor();
    await other.close();
    console.log(
      engine.name(),
      "sandbox, keyboard, stage navigation and second tab passed",
    );
  } finally {
    await b.close();
  }
}
