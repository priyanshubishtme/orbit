import {
  existsSync,
  readFileSync,
  renameSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { file, verify } from "./model.mjs";
import { randomUUID } from "node:crypto";

let model;
async function load() {
  await verify();
  const { getLlama } = await import("node-llama-cpp");
  const engine = await getLlama({ gpu: false, build: "never" });
  return engine.loadModel({ modelPath: file });
}
async function generate(prompt) {
  const { LlamaChatSession } = await import("node-llama-cpp");
  model ??= load();
  const context = await (
    await model
  ).createContext({ contextSize: 2048, threads: 4 });
  try {
    const session = new LlamaChatSession({
      contextSequence: context.getSequence(),
      systemPrompt:
        "You are Orbit, a concise study tutor. Give one clear explanation and a short worked example. If uncertain say so.",
    });
    return await session.prompt(prompt, {
      maxTokens: 220,
      temperature: 0.25,
      signal: AbortSignal.timeout(120000),
    });
  } finally {
    await context.dispose();
  }
}

export function assistant(dir = "cache/personal", infer = generate) {
  mkdirSync(dir, { recursive: true });
  const path = dir + "/schedule.json";
  const jobs = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : [];
  const save = () => {
    writeFileSync(path + ".tmp", JSON.stringify(jobs), { mode: 0o600 });
    renameSync(path + ".tmp", path);
  };
  let pending = 0,
    queue = Promise.resolve(),
    running = false;
  const ask = (prompt) => {
    if (pending >= 4) throw Error("Assistant busy. Try again shortly.");
    pending++;
    const task = queue.then(() => infer(prompt)).finally(() => pending--);
    queue = task.catch(() => {});
    return task;
  };
  function text(value) {
    if (typeof value !== "string" || !value.trim() || value.length > 1000)
      throw Error("Use 1 to 1000 characters");
    return value.trim();
  }
  async function tick(now = Date.now()) {
    if (running || pending >= 4) return;
    const job = jobs.find(
      (j) => j.next && j.next <= now && (!j.retry || j.retry <= now),
    );
    if (!job) return;
    running = true;
    try {
      job.answer = await ask(job.prompt);
      job.finished = Date.now();
      delete job.error;
      delete job.retry;
      if (job.daily) {
        const d = new Date(job.next);
        do {
          d.setDate(d.getDate() + 1);
        } while (d.getTime() <= now);
        job.next = d.getTime();
      } else job.next = null;
    } catch {
      job.error = "Local generation failed. Retrying in five minutes.";
      job.retry = now + 300000;
    } finally {
      running = false;
      save();
    }
  }
  async function handle({ action, prompt, at, daily, id }) {
    if (action === "ask") return { answer: await ask(text(prompt)) };
    if (action === "schedule") {
      if (jobs.length >= 24) throw Error("Remove an existing schedule first");
      if (
        !Number.isSafeInteger(at) ||
        at < Date.now() - 60000 ||
        at > Date.now() + 366 * 86400000
      )
        throw Error("Select a time within one year");
      jobs.push({
        id: randomUUID(),
        prompt: text(prompt),
        next: at,
        daily: daily === true,
      });
      save();
    } else if (action === "remove") {
      const index = jobs.findIndex((j) => j.id === id);
      if (index < 0) throw Error("Schedule no longer exists");
      jobs.splice(index, 1);
      save();
    } else if (action !== "list") throw Error("Unknown assistant action");
    return { available: existsSync(file), jobs, pending };
  }
  return { handle, tick };
}
