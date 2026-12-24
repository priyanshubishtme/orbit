import WebSocket from "ws";
import assert from "node:assert/strict";
import { once } from "node:events";
import { unlink } from "node:fs/promises";
import { setTimeout as delay } from "node:timers/promises";
const origin = process.env.URL;
if (
  !process.env.ORBIT_TEST_PORT ||
  origin !== "http://127.0.0.1:" + process.env.ORBIT_TEST_PORT
)
  throw Error("Use npm run verify:storage");
for (const drive of [2048, 4096]) {
  for (let round = 0; round < 2; round++) {
    const ws = new WebSocket(origin.replace("http", "ws") + "/linux", {
      origin,
    });
    const closed = once(ws, "close");
    let line = "",
      id = 0,
      callback,
      fail,
      log = "";
    const pending = () =>
      new Promise((ok, no) => {
        callback = ok;
        fail = no;
      });
    const ready = pending();
    const timer = setTimeout(() => ws.terminate(), 100000);
    ws.on("close", () => fail(Error("Guest stopped " + log.slice(-700))));
    ws.on("message", (buf) => {
      if (!buf[0]) {
        log += buf.subarray(1).toString();
        return;
      }
      line += buf.subarray(1).toString();
      if (!line.endsWith("\n")) return;
      const value = line.trim();
      line = "";
      if (value === "READY") return callback();
      const [seq, error, result] = JSON.parse(value);
      assert.equal(seq, id);
      if (error) fail(Error(error));
      else callback(result);
    });
    function run(action, data) {
      const result = pending();
      ws.send(
        Buffer.concat([
          Buffer.from([1]),
          Buffer.from(JSON.stringify([++id, action, data]) + "\n"),
        ]),
      );
      return result;
    }
    try {
      await once(ws, "open");
      const ram = round && drive === 4096 ? 4096 : 512;
      ws.send(JSON.stringify({ ram, drive, network: false }));
      await ready;
      const metrics = await run("monitor");
      console.log(drive, round, metrics, log.slice(-400));
      assert.ok(
        metrics.total > ram * 0.75 &&
          metrics.total < ram &&
          metrics.disk[1] > drive * 1e6,
      );
      if (!round) {
        await run("write", ["reports/n.txt", "orbit"]);
        await run("drive", ["archive", "reports/n.txt"]);
        await assert.rejects(run("drive", ["archive", "reports/n.txt"]));
      } else {
        assert.deepEqual(await run("drive", ["list", "reports"]), [
          ["n.txt", false, 5],
        ]);
        await run("drive", ["retrieve", "reports/n.txt"]);
        assert.deepEqual(await run("test", "cat reports/n.txt"), [0, "orbit"]);
        await assert.rejects(run("drive", ["list", "../"]));
      }
    } finally {
      ws.close();
      await closed;
      clearTimeout(timer);
      await delay(1000);
    }
  }
  await unlink(
    "cache/desktop-test-" +
      process.env.ORBIT_TEST_PORT +
      "/drives/home-" +
      drive +
      ".raw",
  );
}
console.log("512 MiB guest and 2/4 GiB drive persistence passed");
