import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
  cacheDir: "node_modules/.vite-peer-test",
});
const browser = await chromium.launch({ channel: "msedge" });
try {
  await server.listen();
  async function participant() {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    await page.route("**/vm/server.json", (route) =>
      route.fulfill({ json: { available: true } }),
    );
    await page.routeWebSocket("**/linux", (socket) =>
      socket.onMessage(() => {}),
    );
    await page.addInitScript(() => {
      localStorage.vira ??= JSON.stringify({ engine: "Server", ram: 512 });
      const Peer = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Peer {
        constructor() {
          super({ iceServers: [] });
        }
      };
    });
    await page.goto(server.resolvedUrls.local[0]);
    await page.click('nav [title="Study room"]');
    await page.getByText("Study with a partner").click();
    return page;
  }
  const a = await participant(),
    b = await participant();
  await a.getByRole("button", { name: "Create invite" }).click();
  await a.getByLabel("Your connection code").waitFor();
  const invite = await a.getByLabel("Your connection code").inputValue();
  assert.ok(invite.length > 100);
  await b.getByRole("button", { name: "Join with code" }).click();
  await b.getByLabel("Partner connection code").fill("not a code");
  await b.getByRole("button", { name: "Connect", exact: true }).click();
  await b.getByText(/valid.*code/).waitFor();
  await b.getByLabel("Partner connection code").fill(invite);
  await b.getByRole("button", { name: "Connect", exact: true }).click();
  await b.getByLabel("Your connection code").waitFor();
  const reply = await b.getByLabel("Your connection code").inputValue();
  await a.getByLabel("Partner connection code").fill(reply);
  await a.getByRole("button", { name: "Connect", exact: true }).click();
  await a.getByText("Connected to one partner").waitFor();
  await b.getByText("Connected to one partner").waitFor();
  await a.getByLabel("Message to study partner").fill("<b>Ready to study?</b>");
  await a.getByRole("button", { name: "Send", exact: true }).click();
  await b.getByText("<b>Ready to study?</b>", { exact: true }).waitFor();
  assert.equal(await b.locator(".peer-messages b").count(), 0);
  await b.getByLabel("Message to study partner").fill("Yes, let's start.");
  await b.getByRole("button", { name: "Send", exact: true }).click();
  await a.getByText("Yes, let's start.", { exact: true }).waitFor();
  await a
    .locator('[id="Study room"]')
    .screenshot({ path: "cache/study-partner.png" });
  await a.getByRole("button", { name: "Disconnect" }).click();
  await b.getByText(/Partner disconnected/).waitFor();
  assert.equal(await a.locator(".peer-messages").textContent(), "");
  assert.equal(await b.locator(".peer-messages").textContent(), "");
  assert.ok(
    !(await a.evaluate(() => localStorage.vira)).includes("Ready to study"),
  );
  console.log(
    "Two real local WebRTC peers exchanged messages, rejected an invalid code and cleared chat on disconnect",
  );
} finally {
  await browser.close();
  await server.close();
}
