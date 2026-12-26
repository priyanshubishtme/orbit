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
  const suites = {
    "--provider": ["provider"],
    "--file-actions": ["server"],
    "--focus-site": ["focus-site"],
    "--budget": ["budget"],
    "--storage": ["storage"],
    "--nano": ["nano"],
    "--library": ["library"],
    "--study": ["study-path"],
    "--labs": ["linux"],
    "--lessons": ["linux"],
    "--imports": ["package-import"],
    "--gui": ["gui"],
    "--studios": ["studio"],
    "--tools": ["tools"],
    "--nora": ["actions", "local", "schedule"],
    "--linux": [
      "server",
      "gui",
      "nano",
      "packages",
      "workbench",
      "library",
      "linux",
    ],
    "--packages": ["workbench"],
    "--native": ["native"],
  };
  suites["--server"] = [...suites["--nora"], ...suites["--linux"]];
  const key = process.argv[2] || "--native";
  if (!Object.hasOwn(suites, key)) throw Error("Unknown test suite");
  const site = await fetch(env.URL + "/download/setup.html");
  if (!site.ok || !(await site.text()).includes("data-download"))
    throw Error("Build the Orbit download page before running desktop tests");
  for (const name of suites[key]) {
    const args = [name + "-test.mjs"];
    if (key === "--labs") args.push("--labs");
    console.log("Testing", name);
    const test = spawn(process.execPath, args, {
      env,
      stdio: "inherit",
      windowsHide: true,
    });
    const [code] = await once(test, "exit");
    if (code !== 0) {
      process.exitCode = code ?? 1;
      break;
    }
    await wait(1500);
  }
} finally {
  // Wait for WebView2 to release its socket and the guest to exit.
  await wait(1800);
  if (service.exitCode === null) service.kill();
}
