import { chromium } from "playwright-core";
import { createServer } from "node:http";
import { randomUUID } from "node:crypto";
import { once } from "node:events";
import assert from "node:assert/strict";

const key = randomUUID();
const messages = [];
const endpoint = createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", process.env.URL);
  res.setHeader("Access-Control-Allow-Headers", "Authorization,Content-Type");
  if (req.method === "OPTIONS") return res.end();
  let raw = "";
  for await (const part of req) raw += part;
  messages.push(JSON.parse(raw));
  if (req.headers.authorization !== "Bearer " + key) res.statusCode = 403;
  res.end(
    JSON.stringify({
      choices: [{ message: { content: "<strong>provider answer</strong>" } }],
    }),
  );
}).listen(0, "127.0.0.1");
await once(endpoint, "listening");
const b = await chromium.launch({ channel: "msedge" });
try {
  const p = await b.newPage();
  p.setDefaultTimeout(18000);
  await p.routeWebSocket("**/linux", (socket) => socket.onMessage(() => {}));
  await p.goto(process.env.URL);
  const launch = () => p.click("nav [title=Assistant]");
  await launch();
  const assistant = p.locator("#Assistant");
  await assistant.locator("form input").first().fill("Explain a process");
  const provider = assistant.locator(".provider");
  await provider.locator("summary").click();
  await provider
    .getByLabel("Full endpoint")
    .fill(
      "http://127.0.0.1:" + endpoint.address().port + "/v1/chat/completions",
    );
  await provider.getByLabel("Provider model").fill("fixture");
  await provider.getByLabel("API key if required").fill(key);
  const send = () => provider.getByText("Ask provider").click();
  p.once("dialog", (d) => d.dismiss());
  await send();
  assert.equal(messages.length, 0);
  p.once("dialog", (d) => d.accept());
  await send();
  await provider
    .getByText("<strong>provider answer</strong>", { exact: true })
    .waitFor();
  assert.equal(await provider.locator(".api-output strong").count(), 0);
  assert.deepEqual(messages[0].messages, [
    { role: "user", content: "Explain a process" },
  ]);
  assert.equal(
    await p.evaluate((k) => JSON.stringify(localStorage).includes(k), key),
    false,
  );
  await p.click("#Assistant [title=Close]");
  await launch();
  assert.equal(await p.getByLabel("API key if required").inputValue(), "");
  console.log(
    "Provider cancellation, loopback request, text-only rendering and key disposal passed",
  );
} finally {
  await b.close();
  endpoint.close();
}
