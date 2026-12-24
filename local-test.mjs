import { chromium } from "playwright-core";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  channel: process.env.CHANNEL || "msedge",
});
try {
  const p = await browser.newPage({
    viewport: { width: 1440, height: 900 },
    reducedMotion: "reduce",
  });
  const errors = [];
  p.on("pageerror", (e) => errors.push(e.message));
  p.setDefaultTimeout(120000);
  await p.goto(process.env.URL || "http://127.0.0.1:4180");
  await p.getByText("Linux online", { exact: true }).waitFor();
  await p.screenshot({ path: "cache/orbit-desktop.png" });
  await p.click("nav [title=Assistant]");
  await p.getByText("Generate locally", { exact: true }).waitFor();
  const input = p.getByLabel("Question", { exact: true });
  await input.fill("What is RAM? Explain in one sentence.");
  await input.press("Enter");
  await p.getByText("Save answer in Notes", { exact: true }).click();
  const reply = await p.locator("#Assistant .local-response p").innerText();
  assert.ok(reply.length > 15);
  assert.equal(await p.inputValue("#Notes textarea"), reply);
  await p.click("#Notes [title=Close]");
  const next = p.waitForRequest(
    (r) => r.url().endsWith("/assistant") && r.postDataJSON().action === "ask",
  );
  await input.fill("How does that compare with disk storage? Answer briefly.");
  await input.press("Enter");
  const body = (await next).postDataJSON();
  assert.equal(body.stream, true);
  assert.equal(body.history.length, 1);
  assert.match(body.history[0].question, /RAM/);
  await p.getByText("Read 1 recent answer on this PC.").waitFor();
  assert.ok(
    (await p.locator("#Assistant .local-response p").innerText()).length > 10,
  );
  await p.getByText("Clear chat", { exact: true }).click();
  assert.equal(await input.inputValue(), "");
  assert.equal(await p.locator("#Assistant .chat-turns span").count(), 0);
  assert.equal(await p.locator("#Assistant .local-response p").innerText(), "");
  console.log("Follow-up question ran through local Qwen and chat cleared");
  await p.getByText("Quiz me", { exact: true }).click();
  assert.match(await input.inputValue(), /practice question/);
  await input.press("Enter");
  await p.getByText("Stop generating", { exact: true }).click();
  await p.getByText(/Generation stopped/).waitFor();
  await p.getByText("Clear chat", { exact: true }).click();
  const run = async (text) => {
    await input.fill(text);
    await input.press("Enter");
  };
  await run("Open XCalc");
  await p.locator("#Display canvas[data-rendered]").waitFor();
  await p.click("nav [title=Assistant]");
  await run("Find Linux package xeyes");
  await p
    .locator("#Display .package-results")
    .getByText(/^xeyes-/)
    .first()
    .waitFor();
  await p.click("nav [title=Assistant]");
  await run("List Linux apps");
  await p
    .locator(".action-result")
    .getByText(/1 · xcalc/)
    .waitFor();
  await run("Switch to Linux app 1");
  await p.locator("#Display canvas[data-rendered]").waitFor();
  await p.click("#Display [title=Close]");
  await p.click("nav [title=Assistant]");
  console.log(
    "Nora launched XCalc, found Xeyes, listed sessions and switched back",
  );
  await input.fill("process");
  await p.getByText("Find in notes & lessons", { exact: true }).click();
  await p
    .locator("#Assistant")
    .getByRole("button", { name: /^Day / })
    .first()
    .waitFor();
  assert.deepEqual(errors, []);
  console.log(
    "Linux, local generation, answer saved in Notes and lesson search passed",
  );
} finally {
  await browser.close();
}
