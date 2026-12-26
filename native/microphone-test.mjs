// Real microphone integration test: isolated WebView2 profile and local peer.
// It grants microphone permission only to the disposable loopback test origin.
import { chromium } from "playwright-core";
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
import assert from "node:assert/strict";

async function port() {
  const probe = createServer(); probe.listen(0, "127.0.0.1");
  await once(probe, "listening"); const number = probe.address().port;
  await new Promise(resolve => probe.close(resolve)); return number;
}
async function until(fn, timeout = 30000) {
  const start = Date.now();
  while (Date.now() - start < timeout) { const value = await fn(); if (value) return value; await wait(200); }
  throw Error("Timed out waiting for the isolated test environment.");
}
const servicePort = await port(), workspacePort = await port(), sitesPort = await port();
const origin = `http://127.0.0.1:${servicePort}`;
const env = { ...process.env, PORT:String(servicePort), ORBIT_TEST_PORT:String(servicePort),
  ORBIT_TEST_Workspace:String(workspacePort), ORBIT_TEST_Sites:String(sitesPort) };
const service = spawn(process.execPath, ["server.mjs", "--test-workspace", "--sign-in"], {env, windowsHide:true, stdio:"ignore"});
let host, edge;
try {
  await until(async () => { try { return (await fetch(origin + "/vm/server.json")).ok; } catch { return false; } });
  host = spawn("cache/desktop/OrbitTest.exe", [], {env, windowsHide:true, stdio:"ignore"});
  await until(async () => { try { return (await fetch(`http://127.0.0.1:${workspacePort}/json/version`)).ok; } catch { return false; } });
  const native = await chromium.connectOverCDP(`http://127.0.0.1:${workspacePort}`);
  const nativeContext = native.contexts()[0];
  await nativeContext.grantPermissions(["microphone"], {origin});
  const a = await until(() => nativeContext.pages()[0]);
  await a.waitForSelector("body[data-desktop]");
  edge = await chromium.launch({channel:"msedge"});
  const context = await edge.newContext();
  const b = await context.newPage();
  await b.goto(origin);
  for (const page of [a,b]) {
    page.setDefaultTimeout(30000);
    await page.evaluate(() => {
      const Peer = window.RTCPeerConnection;
      window.RTCPeerConnection = class extends Peer {
        constructor() { super({iceServers:[]}); window.micTestPeer = this; }
      };
      const getMedia = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices);
      navigator.mediaDevices.getUserMedia = async options => {
        const stream = await getMedia(options); window.micTestStream = stream; return stream;
      };
    });
    await page.click('nav [title="Study room"]');
    await page.getByText("Study with a partner").click();
  }
  await a.getByRole("button",{name:"Create invite"}).click();
  await a.getByLabel("Your connection code").waitFor();
  const offer = await a.getByLabel("Your connection code").inputValue();
  await b.getByRole("button",{name:"Join with code"}).click();
  await b.getByLabel("Partner connection code").fill(offer);
  await b.getByRole("button",{name:"Connect",exact:true}).click();
  await b.getByLabel("Your connection code").waitFor();
  await a.getByLabel("Partner connection code").fill(await b.getByLabel("Your connection code").inputValue());
  await a.getByRole("button",{name:"Connect",exact:true}).click();
  await a.getByText("Connected to one partner").waitFor();
  await b.getByText("Connected to one partner").waitFor();
  await a.getByRole("button",{name:"Turn on microphone"}).click();
  await a.getByText("Microphone on · sharing with your partner").waitFor();
  assert.equal(await a.evaluate(() => window.micTestStream.getAudioTracks()[0].readyState), "live");
  await b.waitForFunction(async () => [...(await window.micTestPeer.getStats()).values()].some(r => r.type === "inbound-rtp" && r.kind === "audio" && r.packetsReceived > 0));
  await a.getByRole("button",{name:"Disconnect"}).click();
  assert.equal(await a.evaluate(() => window.micTestStream.getAudioTracks()[0].readyState), "ended");
  console.log("Real microphone packets reached a local peer from Orbit WebView2; capture stopped on disconnect. Permission was granted to the test origin by automation.");
} finally {
  if (edge) await edge.close();
  if (host && host.exitCode === null) host.kill();
  if (service.exitCode === null) service.kill();
}
