import assert from "node:assert/strict";
import { chromium } from "playwright-core";
const origin = process.env.URL || "http://127.0.0.1:4180";
const b = await chromium.launch({ channel: "msedge" });
const call = async (action, params = {}) => {
  const res = await fetch(origin + "/assistant", {
    method: "POST",
    headers: { origin, "Content-Type": "application/json" },
    body: JSON.stringify({ action, ...params }),
  });
  return res.json();
};
const prompt = "Summarize RAM in one short sentence. Test " + Date.now();
let id;
try {
  const p = await b.newPage();
  await p.goto(origin);
  await p.click("nav [title=Assistant]");
  await p.fill("#Assistant form input", prompt);
  const time = new Date();
  await p.fill(
    "#Assistant input[type=datetime-local]",
    new Date(time.getTime() - time.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16),
  );
  await p.getByRole("button", { name: "Schedule", exact: true }).click();
  await p.getByText(prompt, { exact: true }).waitFor();
  await p.close();
  console.log("No Orbit tab open");
  for (let i = 0; i < 75; i++) {
    const job = (await call("list")).jobs.find((j) => j.prompt === prompt);
    id = job.id;
    if (job.answer) {
      assert.match(job.answer.split("Academy source")[0], /memory/i);
      assert.doesNotMatch(job.answer, /Department of Energy/i);
      console.log("Unattended run passed", job.answer.slice(0, 120));
      break;
    }
    if (i === 74) throw Error("No answer");
    await new Promise((r) => setTimeout(r, 2000));
  }
} finally {
  await b.close();
  id ??= (await call("list")).jobs.find((j) => j.prompt === prompt)?.id;
  if (id) await call("remove", { id });
}
