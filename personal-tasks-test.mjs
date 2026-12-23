import assert from "node:assert/strict";
import { earlierUnfinished, carryUnfinished } from "./personal-tasks.js";

const history = {};
history["2026-1-2"] = [
  { text: "Write", done: false },
  { text: "Done", done: true },
];
history["2026-1-10"] = [{ text: "Practice", done: false }];
history["2026-2-3"] = [{ text: "Today", done: false }];
history["2026-2-30"] = [{ text: "Invalid date", done: false }];
history["2026-10-1"] = [{ text: "Future", done: false }];

assert.equal(earlierUnfinished(history, "2026-2-3").length, 2);
assert.equal(carryUnfinished(history, "2026-2-3"), 2);
assert.deepEqual(
  history["2026-2-3"].map((task) => task.text),
  ["Today", "Write", "Practice"],
);
assert.equal(history["2026-1-2"][0].carriedTo, "2026-2-3");
assert.equal(history["2026-1-2"][0].done, false);
assert.equal(carryUnfinished(history, "2026-2-3"), 0);
assert.equal(carryUnfinished(history, "2026-2-4"), 3);
assert.equal(carryUnfinished(history, "2026-2-4"), 0);
