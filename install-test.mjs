import { chromium } from "playwright-core";
import assert from "node:assert/strict";

// Edge refuses app installation in a private window. Playwright creates a temporary profile.
const context = await chromium.launchPersistentContext("", {
  channel: process.env.CHANNEL || "msedge",
});
try {
  const page = await context.newPage();
  const session = await context.newCDPSession(page);
  await page.goto(process.env.URL || "http://localhost:4173/");
  await page.waitForSelector("nav [title=Store]");
  const { installabilityErrors } = await session.send(
    "Page.getInstallabilityErrors",
  );
  assert.deepEqual(installabilityErrors, []);
  const { primaryIcon } = await session.send("Page.getManifestIcons");
  assert.ok(primaryIcon);
  console.log("Installability checks and application icon passed");
} finally {
  await context.close();
}
