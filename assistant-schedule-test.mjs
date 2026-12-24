import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { assistant } from "./assistant.mjs";

const dir = await mkdtemp(join(tmpdir(), "orbit-schedule-"));
const realNow = Date.now;
let clock = realNow();
Date.now = () => clock;
try {
  const messages = [];
  const chat = assistant(dir, async (...args) => {
    messages.push(args);
    return "result";
  });
  const history = [{ question: "Explain memory", answer: "RAM" }];
  await chat.handle({ action: "ask", prompt: "Why?", history });
  await chat.handle({ action: "ask", prompt: "New topic" });
  await chat.handle({ action: "plan", prompt: "Open Files", history });
  assert.deepEqual(messages, [
    ["Why?", false, history],
    ["New topic", false, []],
    ["Open Files", true, []],
  ]);
  await assert.rejects(
    chat.handle({
      action: "ask",
      prompt: "Too many",
      history: [...history, ...history, ...history],
    }),
  );
  await assert.rejects(
    chat.handle({
      action: "ask",
      prompt: "Bad",
      history: [{ type: "system" }],
    }),
  );
  let calls = 0;
  const slow = assistant(dir, async () => {
    calls++;
    clock += 2 * 86400000;
    return "done";
  });
  const due = clock;
  await slow.handle({
    action: "schedule",
    prompt: "daily lesson",
    at: due,
    daily: true,
  });
  await slow.tick(due);
  let job = (await slow.handle({ action: "list" })).jobs[0];
  assert.equal(job.finished, clock);
  assert.ok(job.next > clock);
  assert.equal(calls, 1);
  await slow.tick(clock);
  assert.equal(calls, 1);
  await slow.handle({ action: "remove", id: job.id });
  calls = 0;
  const failing = assistant(dir, async () => {
    calls++;
    clock += 600000;
    throw Error("offline");
  });
  const dueAgain = clock;
  await failing.handle({
    action: "schedule",
    prompt: "retry lesson",
    at: dueAgain,
  });
  await failing.tick(dueAgain);
  job = (await failing.handle({ action: "list" })).jobs[0];
  assert.equal(job.retry, clock + 300000);
  assert.match(job.error, /Retrying/);
  const resumed = assistant(dir, async () => {
    calls++;
    return "recovered";
  });
  await resumed.tick(job.retry - 1);
  assert.equal(calls, 1);
  clock = job.retry;
  await resumed.tick(clock);
  job = (await resumed.handle({ action: "list" })).jobs[0];
  assert.equal(calls, 2);
  assert.equal(job.answer, "recovered");
  assert.equal(job.next, null);
  assert.equal(job.retry, undefined);
  assert.equal(job.error, undefined);
  const restarted = assistant(dir, async () => "unused");
  assert.equal(
    (await restarted.handle({ action: "list" })).jobs[0].answer,
    "recovered",
  );
  console.log("Assistant scheduling after slow runs, retry and restart passed");
} finally {
  Date.now = realNow;
  await rm(dir, { recursive: true, force: true });
}
