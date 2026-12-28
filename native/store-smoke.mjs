// Run against the staged desktop payload before publishing a bundle.
import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtempSync } from "node:fs";
import { createServer } from "node:net";
import { resolve } from "node:path";
import { setTimeout as wait } from "node:timers/promises";
import WebSocket from "ws";

const stage = resolve(process.argv[2] || ".");
assert.ok(process.argv[2], "Pass the staged desktop directory.");
const probe = createServer().listen(0, "127.0.0.1");
await once(probe, "listening");
const port = probe.address().port;
await new Promise(r => probe.close(r));
const url = "http://127.0.0.1:" + port;
const data = mkdtempSync(resolve("cache/store-smoke-"));
const child = spawn(resolve(stage, "runtime/node.exe"), ["server.mjs", "--desktop-child"], {
  cwd: stage, env: { ...process.env, PORT: String(port), ORBIT_DATA: data },
  stdio: ["pipe", "pipe", "pipe"], windowsHide: true,
});
let errors = "", socket;
child.stderr.on("data", b => errors += b);
child.stdout.resume();
try {
  let ready = false;
  for (let i = 0; i < 100 && child.exitCode === null; i++) {
    try { ready = (await (await fetch(url + "/vm/server.json")).json()).available; } catch {}
    if (ready) break;
    await wait(200);
  }
  assert.ok(ready, "Desktop server did not start: " + errors);
  for (const path of ["/", "/download/room.html", "/catalog?q=python"]) {
    const response = await fetch(url + path, { headers: { "sec-fetch-site": "same-origin" } });
    assert.ok(response.ok, path + " returned " + response.status);
  }
  socket = new WebSocket("ws://127.0.0.1:" + port + "/linux", { origin: url });
  await once(socket, "open");
  let output = "", sent = false;
  socket.on("message", data => {
    if (data[0] !== 0) return;
    output += data.subarray(1).toString();
    if (!sent && /\$ ?$/.test(output)) {
      sent = true;
      socket.send(Buffer.concat([Buffer.from([0]), Buffer.from("uname -m; printf 'orbit_%s\\n' ready\n")]));
    }
  });
  socket.send(JSON.stringify({ ram: 512, drive: 0, network: false }));
  for (let i = 0; i < 240 && !output.includes("orbit_ready") && child.exitCode === null; i++) await wait(500);
  assert.ok(output.includes("x86_64") && output.includes("orbit_ready"), "Linux command failed: " + output.slice(-1200) + errors);
  console.log("Packaged runtime, pages, catalog and real Linux commands passed.");
} finally {
  socket?.close();
  child.stdin.end();
  for (let i = 0; i < 20 && child.exitCode === null; i++) await wait(250);
  if (child.exitCode === null) child.kill();
}
