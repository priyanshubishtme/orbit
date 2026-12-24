import { webProjects } from "./web-projects.js";
import { science } from "./science.js";
import WebSocket from "ws";
import { lessons } from "./courses.js";
import { once } from "node:events";
import assert from "node:assert/strict";
const origin = process.env.URL || "http://127.0.0.1:4180";
const socket = new WebSocket(origin.replace("http", "ws") + "/linux", {
  origin,
});
let line = "",
  sequence = 0;
socket.on("message", (data) => {
  if (data[0] !== 1) return;
  line += data.subarray(1);
  if (line.endsWith("\n")) {
    const msg = line.trim();
    line = "";
    socket.emit("serial", msg);
  }
});
const read = async () =>
  (await once(socket, "serial", { signal: AbortSignal.timeout(180000) }))[0];
async function request(action, data) {
  socket.send(
    Buffer.concat([
      Buffer.from([1]),
      Buffer.from(JSON.stringify([++sequence, action, data]) + "\n"),
    ]),
  );
  const [id, error, value] = JSON.parse(await read());
  assert.equal(id, sequence);
  assert.equal(error, null);
  return value;
}
try {
  await once(socket, "open");
  const started = Date.now();
  socket.send(
    JSON.stringify({
      ram: process.argv.includes("--labs") ? 512 : 1024,
      network: false,
      drive: 0,
    }),
  );
  assert.equal(await read(), "READY");
  console.log("Server boot in ms", Date.now() - started);
  for (const l of process.argv.includes("--labs")
    ? [...science, ...webProjects]
    : lessons) {
    await request("write", [l.filename, l.starter || "exit 1"]);
    const [bad] = await request("test", l.test);
    await request("write", [l.filename, l.solution]);
    const [code, text] = await request("test", l.test);
    assert.notEqual(
      bad,
      0,
      "Accepted incorrect solution on " + (l.day || l.title),
    );
    assert.equal(code, 0, "Day " + (l.day || l.title) + " " + text);
    console.log(l.day || l.title, bad, code);
  }
  await request("baseline");
  assert.deepEqual(await request("sync"), [[], null]);
  await request("write", ["delta", "hello"]);
  const [removed, chunk] = await request("sync");
  assert.deepEqual(removed, []);
  assert.equal(chunk[0], "delta");
  assert.equal(await request("next"), null);
  await request("commit");
  await request("delete", "delta");
  assert.deepEqual(await request("sync"), [["delta"], null]);
  console.log("Change-only sync passed");
} finally {
  socket.close();
}
