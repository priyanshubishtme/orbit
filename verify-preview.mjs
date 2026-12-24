import { preview } from "vite";
import { spawn } from "node:child_process";
import { once } from "node:events";

// Each browser must reach this build, even when IPv4 and IPv6 localhost
// are serving different workspaces or another app already owns port 4173.
const server = await preview({
  preview: { host: "127.0.0.1", port: 0, open: false },
});
try {
  const URL = "http://127.0.0.1:" + server.httpServer.address().port + "/";
  console.log("Orbit test workspace", URL);
  for (const file of [
    "browser-test",
    "web-test",
    "install-test",
    "workspace-test",
    "activity-test",
    "recovery-test",
    "smoke",
    "desktop-test",
    "settings-test",
    "appearance-test",
    "catalog-test",
  ]) {
    const proc = spawn(process.execPath, [file + ".mjs"], {
      stdio: "inherit",
      env: { ...process.env, URL },
    });
    const [code] = await once(proc, "exit");
    if (code !== 0) throw Error(file + " failed");
  }
} finally {
  await server.close();
}
