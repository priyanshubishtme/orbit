import { availableParallelism } from "node:os";
import { choices, commonAction } from "./control-actions.js";
import { lessons } from "./courses.js";
import {
  existsSync,
  readFileSync,
  renameSync,
  writeFileSync,
  mkdirSync,
} from "node:fs";
import { file, largeFile, verify, modelInstaller } from "./model.mjs";
import { randomUUID } from "node:crypto";

let model, activePath;
async function load(path) {
  await verify(path);
  const { getLlama } = await import("node-llama-cpp");
  const engine = await getLlama({ gpu: false, build: "never" });
  return engine.loadModel({ modelPath: path });
}
function source(prompt) {
  const words = new Set(
    prompt
      .toLowerCase()
      .match(/[a-z0-9]+/g)
      ?.filter(
        (w) =>
          w.length >= 3 &&
          ![
            "you",
            "what",
            "the",
            "how",
            "with",
            "from",
            "for",
            "explain",
            "summarize",
            "one",
            "this",
            "that",
            "and",
            "about",
            "short",
            "test",
            "sentence",
          ].includes(w),
      ),
  );
  const explicit = /\bday\s*(\d+)\b/i.exec(prompt);
  if (explicit && lessons[+explicit[1] - 1]) return lessons[+explicit[1] - 1];
  const rank = lessons
    .map((l) => {
      const title = new Set(l.title.toLowerCase().match(/[a-z0-9]+/g));
      const body = new Set(l.explanation.toLowerCase().match(/[a-z0-9]+/g));
      let score = 0;
      for (const w of words) score += title.has(w) ? 4 : body.has(w) ? 1 : 0;
      return { score, l };
    })
    .sort((a, b) => b.score - a.score);
  return rank[0].score >= 2 ? rank[0].l : null;
}
async function generate(prompt, plan = false, history = [], stream) {
  stream?.signal.throwIfAborted();
  if (plan && commonAction(prompt)) return commonAction(prompt);
  const lesson = plan
    ? null
    : source(prompt) ||
      (history.length ? source(history.at(-1).question) : null);
  const reference = lesson
    ? "Day " + lesson.day + " · " + lesson.title + "\n" + lesson.explanation
    : "";

  const { LlamaChatSession } = await import("node-llama-cpp");
  const chosen = stream?.large ? largeFile : file;
  if (activePath !== chosen && model) {
    await (await model).dispose();
    model = undefined;
  }
  activePath = chosen;
  model ??= load(chosen).catch((e) => {
    model = undefined;
    throw e;
  });
  const context = await (
    await model
  ).createContext({
    contextSize: 2048,
    threads: Math.min(4, Math.max(1, availableParallelism() - 1)),
  });
  try {
    if (plan) {
      const session = new LlamaChatSession({
        contextSequence: context.getSequence(),
        systemPrompt:
          "You control a student desktop. Identify which ONE supported action best fits the user request. Reply only with an exact action from this list. Choose No action if unrelated. Actions: " +
          choices.join(", "),
      });
      const grammar = await (
        await model
      ).llama.createGrammar({
        grammar:
          "root ::= " + choices.map((c) => JSON.stringify(c)).join(" | "),
      });
      const choice = (
        await session.prompt(prompt, {
          grammar,
          maxTokens: 24,
          temperature: 0,
          signal: AbortSignal.timeout(60000),
        })
      ).trim();
      return choices.includes(choice) ? choice : "No action";
    }
    stream?.signal.throwIfAborted();
    const session = new LlamaChatSession({
      contextSequence: context.getSequence(),
      systemPrompt:
        "You are Nora, the Orbit study tutor. Follow the student’s request. Explain briefly with one example unless asked for a hint or quiz. For a quiz, ask one question and wait. Never claim to have performed an action. If uncertain say so.",
    });
    if (history.length) {
      session.setChatHistory([
        ...session.getChatHistory(),
        ...history.flatMap(({ question, answer }) => [
          { type: "user", text: question },
          { type: "model", response: [answer] },
        ]),
      ]);
    }
    const answer = await session.prompt(
      reference
        ? "Use this course passage as the factual basis for your answer.\n" +
            reference +
            "\nQuestion: " +
            prompt
        : prompt,
      {
        maxTokens: 220,
        temperature: 0.1,
        onTextChunk: stream?.send,
        signal: stream
          ? AbortSignal.any([stream.signal, AbortSignal.timeout(120000)])
          : AbortSignal.timeout(120000),
      },
    );
    return answer + (reference ? "\n\nAcademy source · " + reference : "");
  } finally {
    await context.dispose();
  }
}

export function assistant(
  dir = "cache/personal",
  infer = generate,
  installer = modelInstaller(),
) {
  mkdirSync(dir, { recursive: true });
  const advanced = modelInstaller(largeFile);
  const path = dir + "/schedule.json";
  const jobs = existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : [];
  const save = () => {
    writeFileSync(path + ".tmp", JSON.stringify(jobs), { mode: 0o600 });
    renameSync(path + ".tmp", path);
  };
  let pending = 0,
    queue = Promise.resolve(),
    running = false;
  const ask = (prompt, plan = false, history = [], stream) => {
    if (pending >= 4) throw Error("Assistant busy. Try again shortly.");
    pending++;
    const task = queue
      .then(() =>
        stream
          ? infer(prompt, plan, history, stream)
          : infer(prompt, plan, history),
      )
      .finally(() => pending--);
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
        } while (d.getTime() <= Math.max(now, job.finished));
        job.next = d.getTime();
      } else job.next = null;
    } catch {
      job.error = "Local generation failed. Retrying in five minutes.";
      job.retry = Math.max(now, Date.now()) + 300000;
    } finally {
      running = false;
      save();
    }
  }
  async function handle(
    { action, prompt, at, daily, id, history = [], large },
    stream,
  ) {
    if (
      action === "larger" ||
      action === "installLarger" ||
      action === "stopLarger"
    ) {
      if (action === "installLarger") advanced.install().catch(() => {});
      if (action === "stopLarger") advanced.cancel();
      return advanced.status();
    }
    if (action === "installModel") {
      installer.install().catch(() => {}); // status() reports failure; closing the window does not cancel setup
      return installer.status();
    }
    if (action === "stopModel") installer.cancel();
    if (action === "model" || action === "stopModel") return installer.status();
    if (action === "plan") return { choice: await ask(text(prompt), true) };
    if (action === "ask") {
      if (!Array.isArray(history) || history.length > 2)
        throw Error("Use at most two recent answers");
      const turns = history.map((entry) => ({
        question: text(entry?.question).slice(0, 220),
        answer: text(entry?.answer).slice(0, 420),
      }));
      if (large === true) {
        if (!stream || !advanced.status().available)
          throw Error("Install Qwen 1.5B first.");
        stream = { ...stream, large: true };
      }
      return { answer: await ask(text(prompt), false, turns, stream) };
    }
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
    return { available: installer.status().available, jobs, pending };
  }
  return { handle, tick };
}
