import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  readFileSync,
  writeFileSync,
  existsSync,
  mkdirSync,
  copyFileSync,
} from "node:fs";
import { resolve, basename } from "node:path";

if (process.platform !== "win32" || process.arch !== "x64")
  throw Error("The Orbit desktop build requires x64 Windows.");
const version = "1.0.4370.26";
const digest =
  "1c0dacac84b70109b3fd42f90c53a0ba942abc3a87590d7a4e0ccd86e4a06cf4";
const out = resolve("cache/desktop");
const sdk = resolve("cache/websdk", version);
const zip = sdk + ".zip";
mkdirSync(out, { recursive: true });
mkdirSync(sdk, { recursive: true });
let bytes;
if (existsSync(zip)) bytes = readFileSync(zip);
else {
  const r = await fetch(
    `https://api.nuget.org/v3-flatcontainer/microsoft.web.webview2/`.concat(
      version,
      "/microsoft.web.webview2.",
      version,
      ".nupkg",
    ),
  );
  if (!r.ok) throw Error("WebView2 SDK download failed: " + r.status);
  bytes = Buffer.from(await r.arrayBuffer());
}
if (createHash("sha256").update(bytes).digest("hex") !== digest)
  throw Error("Unexpected WebView2 SDK checksum");
if (!existsSync(zip)) writeFileSync(zip, bytes);
const files = [
  "lib/net462/Microsoft.Web.WebView2.Core.dll",
  "lib/net462/Microsoft.Web.WebView2.WinForms.dll",
  "runtimes/win-x64/native/WebView2Loader.dll",
  "NOTICE.txt",
  "LICENSE.txt",
];
const run = (exe, args) =>
  execFileSync(exe, args, { windowsHide: true, stdio: "inherit" });
run(resolve(process.env.WINDIR, "System32/tar.exe"), [
  "-xf",
  zip,
  "-C",
  sdk,
  ...files,
]);
for (const file of files) {
  const from = resolve(sdk, file),
    to = resolve(out, basename(file));
  if (!existsSync(to) || !readFileSync(from).equals(readFileSync(to)))
    copyFileSync(from, to);
}
copyFileSync(resolve("native/Orbit.ico"),resolve(out,"Orbit.ico"));
const test = process.argv.includes("--test");
const staged = process.argv.includes("--staged");
if (test && staged) throw Error("Choose either a test or a staged build.");
const exe = resolve(out, test ? "OrbitTest.exe" : staged ? "Orbit-update.exe" : "Orbit.exe");
run(
  resolve(process.env.WINDIR, "Microsoft.NET/Framework64/v4.0.30319/csc.exe"),
  [
    test ? "/define:TEST" : "/define:RELEASE",
    "/nologo",
    "/target:winexe",
    "/platform:x64",
    "/optimize+",
    "/utf8output",
    "/codepage:65001",
    "/out:" + exe,
    "/win32icon:" + resolve(out, "Orbit.ico"),
    "/win32manifest:" + resolve("native/app.manifest"),
    "/r:System.Web.Extensions.dll",
    "/r:System.Net.Http.dll",
    "/r:Microsoft.CSharp.dll",
    ...files.slice(0, 2).map((f) => "/r:" + resolve(out, basename(f))),
    resolve("native/Orbit.cs"),
    resolve("native/Runtime.cs"),
    resolve("native/Tabs.cs"),
    resolve("native/Android.cs"),
  ],
);
console.log("Built", exe);
