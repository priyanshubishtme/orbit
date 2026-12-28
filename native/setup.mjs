import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const run = (file, ...args) =>
  execFileSync(file, args, { stdio: "inherit", windowsHide: true });
const npm = (command) => run("cmd.exe", "/d", "/c", "npm " + command);
try {
  if (process.platform !== "win32" || process.arch !== "x64")
    throw Error("Orbit desktop needs 64-bit Windows.");
  if (+process.versions.node.split(".")[0] < 24)
    throw Error("Install Node.js 24 or newer from https://nodejs.org/");
  if (
    !existsSync(
      resolve(
        process.env.WINDIR,
        "Microsoft.NET/Framework64/v4.0.30319/csc.exe",
      ),
    )
  )
    throw Error("Install the .NET Framework 4.x Windows components first.");
  run(
    "python",
    "-c",
    "import sys; sys.exit('Install Python 3.11 or newer from https://python.org') if sys.version_info < (3,11) else print(sys.version)",
  );
  console.log("ORBIT_PROGRESS 8 Checking Microsoft WebView2");
  run("powershell.exe", "-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "native/webview2.ps1");
  console.log("ORBIT_PROGRESS 12 Preparing the QEMU emulator");
  run("python", "native/qemu.py");
  console.log("ORBIT_PROGRESS 30 Installing desktop dependencies");
  console.log("1 / 4   Checking desktop dependencies");
  if (!existsSync("node_modules/vite/bin/vite.js")) npm("ci --prefer-offline --no-audit --no-fund");
  else {
    try {
      npm("ls --depth=0");
    } catch {
      npm("install --no-audit --no-fund --no-save");
    }
  }
  console.log("2 / 4   Building Linux guests");
  console.log("ORBIT_PROGRESS 48 Preparing browser Linux");
  run("python", "guest/image.py", "public/vm");
  run("python", "guest/server.py", "cache/server");
  try {
    console.log("ORBIT_PROGRESS 86 Indexing Linux applications");
    npm("run catalog");
  } catch {
    console.warn(
      "Could not refresh the offline catalog. Reconnect and run npm run catalog. Live search works in a networked guest.",
    );
  }
  console.log("3 / 4   Checking Nora");
  if (process.argv.includes("--model") || existsSync("cache/assistant.gguf"))
    npm("run model");
  else
    console.log(
      "Direct commands enabled. For local answers use Install Orbit.cmd --model or npm run model.",
    );
  const noShortcuts = process.argv.includes("--no-shortcuts");
  console.log(noShortcuts ? "4 / 4   Building Orbit without shortcuts" : "4 / 4   Building Orbit and registering shortcuts");
  console.log("ORBIT_PROGRESS 90 Compiling the Windows desktop");
  run("node", "node_modules/vite/bin/vite.js", "build");
  console.log("ORBIT_PROGRESS 93 Preparing the offline guide and study room");
  run("node","download/build.mjs");
  console.log("ORBIT_PROGRESS 95 Building the native Orbit host");
  run("node", "native/build.mjs");
  if (!noShortcuts) run(resolve("cache/desktop/Orbit.exe"), "--install-shortcuts");
} catch (e) {
  console.error(e.message);
  process.exitCode = 1;
}
