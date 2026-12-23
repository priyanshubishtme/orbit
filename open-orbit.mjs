import { execFileSync } from "node:child_process";
import { setTimeout as wait } from "node:timers/promises";
const url = "http://127.0.0.1:4180/";
async function ready() {
  try {
    const res = await fetch(url + "vm/server.json", {
      signal: AbortSignal.timeout(2000),
      redirect: "error",
    });
    return res.ok && (await res.json()).available === true;
  } catch {
    return false;
  }
}
if (!(await ready())) {
  try {
    execFileSync("schtasks.exe", ["/Run", "/TN", "Orbit study server"], {
      windowsHide: true,
    });
  } catch {
    throw Error(
      "Start npm run server or register the Orbit study server with startup.ps1.",
    );
  }
  for (let i = 0; i < 30 && !(await ready()); i++) await wait(500);
  if (!(await ready()))
    throw Error("Orbit did not start. Run npm run server for details.");
}
console.log("Orbit is running at " + url);
