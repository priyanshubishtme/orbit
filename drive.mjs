import {
  openSync,
  readSync,
  closeSync,
  existsSync,
  statSync,
  copyFileSync,
  constants,
  renameSync,
  mkdirSync,
  writeFileSync,
  unlinkSync,
  ftruncateSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { createServer } from "node:net";

function header(file) {
  const fd = openSync(file, "r");
  const buf = Buffer.alloc(512);
  try {
    readSync(fd, buf, 0, 512, 0);
  } finally {
    closeSync(fd);
  }
  return buf;
}
function valid(file, size) {
  if (statSync(file).size !== size * 1048576) return false;
  const h = header(file);
  return (
    h.readUInt16LE(510) === 0xaa55 &&
    h.readUInt16LE(11) === 512 &&
    h.toString("ascii", 82, 87) === "FAT32"
  );
}
export function prepare(file, size) {
  const mark = file + ".new";
  if (!existsSync(file)) {
    writeFileSync(mark, "Orbit blank disk", { mode: 0o600 });
    const fd = openSync(file, "wx", 0o600);
    try {
      ftruncateSync(fd, size * 1048576);
    } finally {
      closeSync(fd);
    }
    return true;
  }
  if (valid(file, size)) {
    if (existsSync(mark)) unlinkSync(mark);
    return false;
  }
  if (
    existsSync(mark) &&
    [0, size * 1048576].includes(statSync(file).size) &&
    !header(file).some(Boolean)
  ) {
    // Only retry our own interrupted first allocation when the entire disk is blank.
    const fd = openSync(file, "r+");
    try {
      const buf = Buffer.alloc(1048576);
      while (readSync(fd, buf) > 0)
        if (buf.some(Boolean)) throw Error("Disk contains data");
      ftruncateSync(fd, size * 1048576);
    } finally {
      closeSync(fd);
    }
    return true;
  }
  throw Error("Unrecognized disk. Preserve the image and restore a backup.");
}
export function manage(root, op, size, copy) {
  if (![256, 1024, 2048, 4096].includes(size))
    throw Error("Choose 256, 1024, 2048 or 4096 MiB");
  mkdirSync(root, { recursive: true });
  const file = join(root, "home-" + size + ".raw");
  if (op === "check") {
    if (!valid(file, size)) throw Error("Unexpected disk header or size");
  } else if (op === "backup") {
    copyFileSync(file, copy, constants.COPYFILE_EXCL);
  } else if (op === "restore") {
    if (!valid(copy, size)) throw Error("Invalid backup size or FAT32 header");
    const temp = file + ".restore-" + Date.now();
    copyFileSync(copy, temp, constants.COPYFILE_EXCL);
    const old = file + ".previous-" + Date.now();
    if (existsSync(file)) renameSync(file, old);
    try {
      renameSync(temp, file);
    } catch (e) {
      if (existsSync(old)) renameSync(old, file);
      throw e;
    }
    if (existsSync(old)) console.log("Prior image retained at", old);
  } else throw Error("Use check, backup or restore");
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  const [, , op, amount, copy] = process.argv;
  const guard = createServer();
  guard.on("error", () => {
    console.error("Stop the server before disk maintenance");
    process.exitCode = 1;
  });
  guard.listen(Number(process.env.PORT || 4180), "127.0.0.1", () => {
    try {
      manage(resolve(process.env.ORBIT_DATA || "cache","drives"), op, Number(amount), copy);
      console.log("Disk operation completed");
    } finally {
      guard.close();
    }
  });
}
