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
  async function participant(focus) {
    const context = await browser.newContext();
    const page = await context.newPage();
    page.setDefaultTimeout(25000);
    await page.route("**/vm/server.json", (route) =>
      route.fulfill({ json: { available: true } }),
    );
    await page.routeWebSocket("**/linux", (socket) =>
      socket.onMessage(() => {}),
    );
    await page.addInitScript(focus => {
      const now = new Date(), day = [now.getFullYear(), now.getMonth() + 1, now.getDate()].join("-");
      localStorage.vira ??= JSON.stringify({ engine: "Server", ram: 512,
        personal: { tracking: true, days: { [day]: { usage: {}, sites: {}, focus } } } });
      const Peer = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Peer {
        constructor() {
          super({ iceServers: [] });
          window.testPeer = this;
        }
      };
      let requested = 0;
      navigator.mediaDevices.getUserMedia = async () => {
        requested++;
        if (window.testDenyMicrophone) throw new Error('Permission denied');
        const context = new AudioContext();
        const source = context.createOscillator();
        const destination = context.createMediaStreamDestination();
        source.connect(destination); source.start();
        const stream = destination.stream;
        window.testAudioStream = stream;
        stream.getAudioTracks()[0].addEventListener('ended', () => { source.stop(); context.close(); });
        return stream;
      };
      window.testMicrophoneRequests = () => requested;
    }, focus);
    await page.goto(server.resolvedUrls.local[0]);
    await page.click('nav [title="Study room"]');
    await page.getByText("Study with a partner").click();
    return page;
  }
  const a = await participant(900),
    b = await participant(1800);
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
  await a.getByRole("button", { name: "Share focus minutes" }).click();
  await b.getByRole("button", { name: "Share focus minutes" }).click();
  await a.getByText("Partner · 30 min", { exact: false }).waitFor();
  await b.getByText("Partner · 15 min", { exact: false }).waitFor();
  assert.match(await a.locator(".peer-score-list li").first().innerText(), /Partner · 30 min/);
  assert.match(await b.locator(".peer-score-list li").first().innerText(), /You · 30 min/);
  await a.getByRole("button", { name: "Stop sharing score" }).click();
  await b.getByText("Partner · 15 min", { exact: false }).waitFor({ state: "hidden" });
  await a.getByRole("button", { name: "Share focus minutes" }).click();
  await b.getByText("Partner · 15 min", { exact: false }).waitFor();
  assert.equal(await a.evaluate(() => window.testMicrophoneRequests()), 0);
  assert.equal(await b.evaluate(() => window.testMicrophoneRequests()), 0);
  await a.evaluate(() => { window.testDenyMicrophone = true; });
  await a.getByRole("button", {name:"Turn on microphone"}).click();
  await a.getByText(/Microphone unavailable: Permission denied/).waitFor();
  await a.evaluate(() => { window.testDenyMicrophone = false; });
  await a.getByRole("button", {name:"Turn on microphone"}).click();
  await a.getByText("Microphone on · sharing with your partner").waitFor();
  assert.equal(await a.evaluate(() => window.testMicrophoneRequests()), 2);
  assert.equal(await b.evaluate(() => window.testMicrophoneRequests()), 0);
  await b.waitForFunction(() => document.querySelector('[aria-label="Partner audio"]')?.srcObject?.getAudioTracks().length > 0);
  await b.waitForFunction(async () => {
    const reports = await window.testPeer.getStats();
    return [...reports.values()].some(report => report.type === 'inbound-rtp' && report.kind === 'audio' && report.packetsReceived > 0);
  });
  await a.getByRole("button", {name:"Turn off microphone"}).click();
  await a.getByText("Microphone off", {exact:true}).waitFor();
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
  await b.getByRole("button", {name:"Turn on microphone"}).click();
  await b.getByText("Microphone on · sharing with your partner").waitFor();
  await a.getByRole("button", { name: "Disconnect" }).click();
  await b.getByText(/Partner disconnected/).waitFor();
  assert.equal(await b.evaluate(() => window.testAudioStream.getAudioTracks()[0].readyState), 'ended');
  assert.equal(await a.locator(".peer-messages").textContent(), "");
  assert.equal(await b.locator(".peer-messages").textContent(), "");
  assert.match(await b.locator(".peer-score-list").innerText(), /No scores shared yet/);
  assert.ok(
    !(await a.evaluate(() => localStorage.vira)).includes("Ready to study"),
  );
  console.log(
    "Two local WebRTC peers exchanged messages and opt-in test audio, rejected an invalid code and cleared chat on disconnect",
  );
} finally {
  await browser.close();
  await server.close();
}
