// Read-only setup checks. This runs before npm dependencies are installed.
import { spawnSync } from "node:child_process";
import { existsSync, statfsSync } from "node:fs";
import { totalmem, freemem } from "node:os";
import { join } from "node:path";

let missing = 0;
const check = (label, ok, detail, optional = false) => {
  if (!ok && !optional) missing++;
  console.log(`${ok ? "OK" : optional ? "INFO" : "FIX"}  ${label}  ${detail}`);
};
const run = (exe, args) => {
  const result = spawnSync(exe, args, { encoding: "utf8", timeout: 8000, windowsHide: true });
  return result.status === 0 ? result.stdout.trim() : "";
};
const win = process.env.WINDIR || "C:\\Windows";
const programs = process.env.ProgramFiles || "C:\\Program Files";
check("Windows", process.platform === "win32" && process.arch === "x64", `${process.platform} ${process.arch}`);
check("Node.js", Number(process.versions.node.split(".")[0]) >= 24, process.version);
const npm = run("cmd.exe", ["/d", "/c", "npm --version"]);
check("npm", !!npm, npm || "Install Node.js with npm.");
const python = run("python", ["-c", "import sys;print(sys.version.split()[0]);sys.exit(sys.version_info<(3,11))"]);
check("Python", !!python, python || "Install Python 3.11 or newer and add it to PATH.");
const webview = run("powershell.exe", ["-NoProfile", "-ExecutionPolicy", "Bypass", "-File", "native/webview2.ps1", "-CheckOnly"]);
check("WebView2 Runtime", !!webview, webview || "Setup will download it from Microsoft if needed.", true);
check("Windows tar", existsSync(join(win, "System32", "tar.exe")), "Required to extract desktop dependencies.");
check("C# compiler", existsSync(join(win, "Microsoft.NET", "Framework64", "v4.0.30319", "csc.exe")), "Requires .NET Framework 4.x.");
const seven = existsSync(join(programs, "7-Zip", "7z.exe")) || !!run("where.exe", ["7z"]);
const localQemu = existsSync("cache/qemu/qemu-system-x86_64.exe");
const qemu = process.env.QEMU || (localQemu ? "cache/qemu/qemu-system-x86_64.exe" : "qemu-system-x86_64.exe");
check("Linux runtime", !!run(qemu, ["--version"]) || (!process.env.QEMU && seven), "Requires QEMU or 7-Zip for the first setup.");
try {
  const disk = statfsSync(".");
  const free = Number(disk.bavail) * Number(disk.bsize) / 1073741824;
  check("Disk", free >= 5, `${free.toFixed(1)} GiB free. Allow 5 GiB plus models and virtual drives.`, true);
} catch { console.log("INFO  Disk  Free space could not be measured."); }
const gib = (bytes) => (bytes / 1073741824).toFixed(1);
check("Host memory", totalmem() >= 7.5 * 1073741824, `${gib(totalmem())} GiB total and ${gib(freemem())} GiB currently free.`, true);
console.log(missing ? `${missing} required checks failed. See INSTALL.md.` : "Required checks passed. See INSTALL.md for setup details.");
process.exitCode = missing ? 1 : 0;
