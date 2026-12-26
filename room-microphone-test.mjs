// Explicit opt-in integration test. Uses the real default microphone, sends
// audio only between local disposable browser contexts, and saves no recording.
import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { createServer } from "vite";

// The optional mode uses Orbit's production STUN configuration. Both peers
// still run on this PC, so it cannot establish cross-network reliability.
const stun = process.argv.includes("--stun");
const server = await createServer({
  server: { host: "127.0.0.1", port: 0, hmr: false, watch: null },
  cacheDir: "node_modules/.vite-microphone-test",
});
const browser = await chromium.launch({ channel: "msedge" });
try {
  await server.listen();
  async function participant() {
    const context = await browser.newContext({ permissions: ["microphone"] });
    const page = await context.newPage();
    page.setDefaultTimeout(30000);
    await page.route("**/vm/server.json", r => r.fulfill({ json: { available: true } }));
    await page.routeWebSocket("**/linux", socket => socket.onMessage(() => {}));
    await page.addInitScript(useStun => {
      localStorage.vira = JSON.stringify({engine:"Server",ram:512});
      const Original = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Original {
        constructor(config) { super(useStun ? config : {iceServers: []}); window.micTestPeer = this; }
      };
      const originalGet = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async options => {
        const stream = await originalGet(options);
        window.micTestStream = stream;
        return stream;
      };
    }, stun);
    await page.goto(server.resolvedUrls.local[0]);
    await page.click('nav [title="Study room"]');
    await page.getByText("Study with a partner").click();
    return page;
  }
  const a = await participant(), b = await participant();
  await a.getByRole("button", {name:"Create invite"}).click();
  await a.getByLabel("Your connection code").waitFor();
  const invite = await a.getByLabel("Your connection code").inputValue();
  await b.getByRole("button", {name:"Join with code"}).click();
  await b.getByLabel("Partner connection code").fill(invite);
  await b.getByRole("button", {name:"Connect",exact:true}).click();
  await b.getByLabel("Your connection code").waitFor();
  await a.getByLabel("Partner connection code").fill(await b.getByLabel("Your connection code").inputValue());
  await a.getByRole("button", {name:"Connect",exact:true}).click();
  await a.getByText("Connected to one partner").waitFor();
  await b.getByText("Connected to one partner").waitFor();
  await a.getByRole("button", {name:"Turn on microphone"}).click();
  await a.getByText("Microphone on · sharing with your partner").waitFor();
  assert.equal(await a.evaluate(() => window.micTestStream.getAudioTracks()[0].readyState), "live");
  await b.waitForFunction(async () => {
    const stats = await window.micTestPeer.getStats();
    return [...stats.values()].some(r => r.type === "inbound-rtp" && r.kind === "audio" && r.packetsReceived > 0);
  });
  const route = await b.evaluate(async () => {
    const stats = await window.micTestPeer.getStats();
    const transport = [...stats.values()].find(r => r.type === "transport" && r.selectedCandidatePairId);
    const pair = transport && stats.get(transport.selectedCandidatePairId);
    return pair ? {
      local: stats.get(pair.localCandidateId)?.candidateType,
      remote: stats.get(pair.remoteCandidateId)?.candidateType,
    } : null;
  });
  await a.getByRole("button", {name:"Disconnect"}).click();
  assert.equal(await a.evaluate(() => window.micTestStream.getAudioTracks()[0].readyState), "ended");
  await b.getByText(/Partner disconnected/).waitFor();
  console.log("Real default microphone sent audio packets locally and stopped on disconnect; no recording saved.", { productionStun: stun, candidateTypes: route });
} finally {
  await browser.close();
  await server.close();
}
