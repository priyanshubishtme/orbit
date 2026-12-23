import { createHash } from "node:crypto";
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  renameSync,
} from "node:fs";
import { pipeline } from "node:stream/promises";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

export const file = resolve("cache/assistant.gguf");
const url =
  "https://huggingface.co/Qwen/Qwen2.5-0.5B-Instruct-GGUF/resolve/main/qwen2.5-0.5b-instruct-q4_k_m.gguf";
export async function verify(path = file) {
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  if (
    hash.digest("hex") !==
    "74a4da8c9fdbcd15bd1f6d01d621410d31c6fc00986f5eb687824e7b93d7a9db"
  )
    throw Error("Model checksum mismatch");
}
if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  mkdirSync("cache", { recursive: true });
  if (!existsSync(file)) {
    const response = await fetch(url);
    if (!response.ok) throw Error("Download failed " + response.status);
    await pipeline(response.body, createWriteStream(file + ".part"));
    await verify(file + ".part");
    renameSync(file + ".part", file);
  } else await verify();
  console.log("Orbit model verified");
}
