import assert from "node:assert/strict";
import { assistant } from "./assistant.mjs";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
const dir = await mkdtemp(join(tmpdir(), "orbit-ai-"));
try {
  const first = assistant(dir);
  const prompt = "In one sentence, what is an operating system?";
  const at = Date.now();
  await first.handle({ action: "schedule", prompt, at, daily: true });
  const second = assistant(dir);
  await second.tick(at + 1);
  const { jobs } = await second.handle({ action: "list" });
  console.log(jobs[0]);
  assert.ok(jobs[0].answer?.length > 10);
  assert.ok(jobs[0].next > at);
  assert.deepEqual(
    (await second.handle({ action: "remove", id: jobs[0].id })).jobs,
    [],
  );
  console.log("Local generation, restart, daily scheduling and removal passed");
} finally {
  await rm(dir, { recursive: true, force: true });
}
