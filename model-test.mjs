import { strict as assert } from "node:assert";
import { mkdtemp, rm, writeFile, readFile, readdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { modelInstaller } from "./model.mjs";
import { assistant } from "./assistant.mjs";
const temp = await mkdtemp(join(tmpdir(), "orbit-model-test-"));
try {
  const file = join(temp, "test.gguf");
  let count = 0;
  const invalid = modelInstaller(file, async () => {
    count++;
    return new Response("bad download");
  });
  const p = invalid.install();
  assert.equal(p, invalid.install());
  await assert.rejects(p, /checksum/);
  assert.equal(count, 1);
  assert.equal(invalid.status().available, false);
  assert.deepEqual(await readdir(temp), []);
  await writeFile(file, "old model");
  await assert.rejects(invalid.install(), /checksum/);
  assert.equal(await readFile(file, "utf8"), "old model");
  const stalled = modelInstaller(file, async (url, { signal }) => {
    assert.match(url, /^https:\/\/huggingface\.co\/Qwen\//);
    signal.throwIfAborted();
    return new Response(new ReadableStream());
  });
  const a = assistant(temp, undefined, stalled);
  const started = await a.handle({
    action: "installModel",
    url: "http://invalid",
  });
  assert.equal(started.busy, true);
  const inflight = stalled.install();
  await a.handle({ action: "stopModel" });
  await assert.rejects(inflight);
  const stopped = await a.handle({ action: "model" });
  assert.equal(stopped.busy, false);
  assert.match(stopped.error, /stopped/);
  assert.deepEqual(await readdir(temp), ["test.gguf"]);
  if (process.argv.includes("--download")) {
    const real = modelInstaller(file);
    await real.install();
    assert.equal(real.status().available, true);
    await real.install();
    assert.deepEqual(await readdir(temp), ["test.gguf"]);
    console.log("Downloaded, verified, installed and reverified 491 MB model");
  }
  console.log(
    "Model integrity, duplicate requests, cancellation and cleanup passed",
  );
} finally {
  await rm(temp, { recursive: true, force: true });
}
