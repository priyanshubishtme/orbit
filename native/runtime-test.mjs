import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";

if (process.platform !== "win32" || process.arch !== "x64")
  throw Error("The Windows runtime test requires x64 Windows.");

mkdirSync("cache", { recursive: true });
const dir = mkdtempSync(resolve("cache/runtime-test-"));
const bundled = join(dir, "runtime", "node.exe");
const runner = join(dir, "runtime-probe.exe");
mkdirSync(join(dir, "runtime"));
copyFileSync(process.execPath, bundled);
writeFileSync(join(dir, "probe.cs"), `
using System;
using System.Diagnostics;
static class Probe {
  static int Main(string[] args) {
    string node = OrbitRuntime.Node(args[0]);
    if (args.Length > 1) { Console.Write(node); return 0; }
    var process = Process.Start(new ProcessStartInfo(node, "--version") {
      UseShellExecute = false, RedirectStandardOutput = true,
      WorkingDirectory = args[0]
    });
    string output = process.StandardOutput.ReadToEnd();
    process.WaitForExit();
    Console.Write(output);
    return process.ExitCode;
  }
}`);
execFileSync(join(process.env.WINDIR, "Microsoft.NET/Framework64/v4.0.30319/csc.exe"), [
  "/nologo", "/out:" + runner, resolve("native/Runtime.cs"), join(dir, "probe.cs"),
]);
const env = { ...process.env, PATH: "" };
const version = execFileSync(runner, [dir], { env, encoding: "utf8" }).trim();
assert.equal(version, process.version, "Bundled Node should run without PATH");
const fallback = execFileSync(runner, [join(dir, "checkout"), "select"], {
  env, encoding: "utf8",
});
assert.equal(fallback, "node.exe", "A source checkout still uses PATH");
console.log("Bundled Node starts with an empty PATH; source checkout uses PATH.");
