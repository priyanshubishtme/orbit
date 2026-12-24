import { createHash } from "node:crypto";
import {
  createReadStream,
  createWriteStream,
  existsSync,
  mkdirSync,
  renameSync,
  rmSync,
  statSync,
} from "node:fs";
import { Transform } from "node:stream";
import { pipeline } from "node:stream/promises";
import { dirname, resolve } from "node:path";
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
// The UI can only request this pinned artifact. It cannot supply paths or URLs.
export function modelInstaller(
  target = file,
  request = fetch,
  validate = verify,
) {
  const size = 491400032;
  let progress = { phase: "idle", received: 0 };
  let running, controller;
  const status = () => ({
    ...progress,
    size,
    busy: !!running,
    available:
      existsSync(target) &&
      statSync(target).size === size &&
      progress.phase !== "error",
  });
  async function run(signal) {
    mkdirSync(dirname(target), { recursive: true });
    const part = target + "." + process.pid + ".part";
    try {
      if (existsSync(target)) {
        progress = { phase: "Checking existing model", received: 0 };
        try {
          await validate(target);
          progress = { phase: "Ready", received: size };
          return;
        } catch (e) {
          if (e.message !== "Model checksum mismatch") throw e;
        }
      }
      progress = { phase: "Downloading", received: 0 };
      const response = await request(url, { signal });
      if (!response.ok) throw Error("Download failed " + response.status);
      const counter = new Transform({
        transform(chunk, encoding, next) {
          progress.received += chunk.length;
          if (progress.received > size)
            return next(Error("Unexpected model size"));
          next(null, chunk);
        },
      });
      await pipeline(
        response.body,
        counter,
        createWriteStream(part, { mode: 0o600 }),
        { signal },
      );
      progress.phase = "Verifying checksum";
      await validate(part);
      signal.throwIfAborted();
      renameSync(part, target);
      progress.phase = "Ready";
    } catch (e) {
      progress = {
        phase: "error",
        received: 0,
        error: signal.aborted ? "Download stopped." : e.message,
      };
      throw e;
    } finally {
      rmSync(part, { force: true });
    }
  }
  return {
    status,
    install() {
      if (!running) {
        controller = new AbortController();
        running = run(controller.signal).finally(() => {
          running = controller = null;
        });
      }
      return running;
    },
    cancel() {
      controller?.abort();
    },
  };
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  await modelInstaller().install();
  console.log("Orbit model verified");
}
