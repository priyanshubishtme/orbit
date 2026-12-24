// Keep native verification independent of the owner's active Linux desktop.
import { spawn } from "node:child_process";
import { createServer } from "node:net";
import { once } from "node:events";
import { setTimeout as wait } from "node:timers/promises";
const probe = createServer();
probe.listen(0, "127.0.0.1");
await once(probe, "listening");
const { port } = probe.address();
await new Promise((r) => probe.close(r));
const env = {
  ...process.env,
  PORT: String(port),
  ORBIT_TEST_PORT: String(port),
  URL: "http://127.0.0.1:" + port,
};
const service = spawn(
  process.execPath,
  ["server.mjs", "--test-workspace", "--sign-in"],
  { env, stdio: "inherit", windowsHide: true },
);
try {
  let ready = false;
  for (let i = 0; i < 50 && service.exitCode === null; i++) {
    try {
      const res = await fetch(env.URL + "/vm/server.json");
      if ((await res.json()).available) {
        ready = true;
        break;
      }
    } catch {}
    await wait(200);
  }
  if (!ready || service.exitCode !== null)
    throw Error("Could not start the isolated Orbit test server");
  const file = process.argv.includes("--storage")
    ? "storage-test.mjs"
    : process.argv.includes("--nano")
      ? "nano-test.mjs"
      : process.argv.includes("--library")
        ? "library-test.mjs"
        : process.argv.includes("--study")
          ? "study-path-test.mjs"
          : "native-test.mjs";
  const test = spawn(
    process.execPath,
    process.argv.includes("--labs") ? ["linux-test.mjs", "--labs"] : [file],
    {
      env,
      stdio: "inherit",
      windowsHide: true,
    },
  );
  const [code] = await once(test, "exit");
  process.exitCode = code ?? 1;
} finally {
  // Wait for WebView2 to release its socket and the guest to exit.
  await wait(1800);
  if (service.exitCode === null) service.kill();
}
