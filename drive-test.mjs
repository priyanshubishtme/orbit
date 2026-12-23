import {
  mkdtempSync,
  rmSync,
  openSync,
  writeSync,
  closeSync,
  existsSync,
} from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import assert from "node:assert/strict";
import { prepare, manage } from "./drive.mjs";
const root = mkdtempSync(join(tmpdir(), "orbit-drive-"));
try {
  const path = join(root, "home-256.raw"),
    copy = join(root, "backup");
  assert.equal(prepare(path, 256), true);
  assert.equal(prepare(path, 256), true);
  const h = Buffer.alloc(512);
  h.writeUInt16LE(512, 11);
  h.write("FAT32", 82);
  h.writeUInt16LE(0xaa55, 510);
  const fd = openSync(path, "r+");
  writeSync(fd, h);
  closeSync(fd);
  assert.equal(prepare(path, 256), false);
  assert.equal(existsSync(path + ".new"), false);
  manage(root, "backup", 256, copy);
  assert.throws(() => manage(root, "backup", 256, copy));
  manage(root, "restore", 256, copy);
  manage(root, "check", 256);
  assert.throws(() => manage(root, "restore", 1024, copy));
  console.log(
    "Blank first boot retry, FAT header checks and independent backup and restore passed",
  );
} finally {
  rmSync(root, { recursive: true, force: true });
}
