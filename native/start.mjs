import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
const exe = "cache/desktop/Orbit.exe";
if (!existsSync(exe))
  throw Error("Run npm run desktop:build before starting Orbit.");
const child = spawn(exe, [], { stdio: "ignore", detached: true });
child.unref();
