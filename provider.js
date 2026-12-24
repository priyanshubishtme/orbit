import { Cloud, ShieldCheck } from "lucide";
export function provider(p, { el, btn, notice, question, signal, me, note }) {
  const pane = el(p, "details", null, "reading provider");
  el(pane, "summary", "Optional AI provider");
  el(
    pane,
    "p",
    "Use a chat completions endpoint that allows requests from Orbit. Only the current question goes to the selected service. It may retain your question and bill your account. Enter still uses local Nora.",
  );
  const field = (name, type, example) => {
    const label = el(pane, "label", name);
    const input = el(label, "input");
    input.type = type;
    input.autocomplete = "off";
    input.spellcheck = false;
    input.placeholder = example;
    input.ariaLabel = name;
    input.maxLength = 1024;
    return input;
  };
  const url = field(
    "Full endpoint",
    "url",
    "http://127.0.0.1:11434/v1/chat/completions",
  );
  const model = field("Provider model", "text", "Model ID from your provider");
  const secret = field(
    "API key if required",
    "password",
    "Held in this window only",
  );
  const actions = el(pane, "div", null, "row");
  const result = el(pane, "div", null, "api-output");
  result.role = "status";
  result.style.whiteSpace = "pre-wrap";
  let abort;
  function clear() {
    abort?.abort();
    secret.value = "";
    result.textContent = "";
    copy.hidden = true;
  }
  signal.addEventListener("abort", clear, { once: true });
  const run = btn(
    actions,
    "Ask provider",
    async () => {
      const prompt = question();
      const target = new URL(url.value);
      const local = ["127.0.0.1", "localhost", "[::1]"].includes(
        target.hostname,
      );
      if (!local && me.focused())
        throw Error("External providers pause during Focus.");
      if (
        !(
          target.protocol === "https:" ||
          (local && target.protocol === "http:")
        ) ||
        target.username ||
        target.password ||
        target.hash ||
        target.search ||
        !target.pathname.endsWith("/chat/completions")
      )
        throw Error(
          "Use an HTTPS chat completions endpoint or a local server without URL credentials.",
        );
      if (!model.value.trim()) throw Error("Choose a provider model.");
      if (
        !confirm(
          "Send this question" +
            (secret.value ? " and the entered key" : "") +
            " to " +
            target.origin +
            "? Provider charges may apply.",
        )
      )
        return;
      abort = new AbortController();
      run.disabled = true;
      cancel.hidden = false;
      copy.hidden = true;
      result.textContent = "Waiting for " + target.hostname + "…";
      try {
        const response = await fetch(target, {
          method: "POST",
          redirect: "error",
          cache: "no-store",
          credentials: "omit",
          referrerPolicy: "no-referrer",
          headers: {
            "Content-Type": "application/json",
            ...(secret.value
              ? { Authorization: "Bearer " + secret.value.trim() }
              : {}),
          },
          body: JSON.stringify({
            model: model.value.trim(),
            messages: [{ role: "user", content: prompt }],
            stream: false,
            max_tokens: 700,
          }),
          signal: AbortSignal.any([abort.signal, AbortSignal.timeout(90000)]),
        });
        if (!response.ok) {
          result.textContent =
            "Provider returned HTTP " +
            response.status +
            ". Check the model, key and quota.";
          return;
        }
        const data = await response.json();
        const text = data?.choices?.[0]?.message?.content;
        if (typeof text !== "string" || !text.trim()) throw Error();
        result.textContent = text.slice(0, 16000);
        copy.onclick = () => note(prompt, result.textContent);
        copy.hidden = false;
      } catch {
        result.textContent = abort.signal.aborted
          ? "Request cancelled."
          : "Could not read the answer. Check connectivity, response format and the provider’s browser access settings.";
      } finally {
        run.disabled = false;
        cancel.hidden = true;
        abort = undefined;
      }
    },
    Cloud,
    "primary",
  );
  const cancel = btn(actions, "Cancel request", () => abort?.abort());
  const copy = btn(actions, "Keep provider answer");
  cancel.hidden = copy.hidden = true;
  btn(
    actions,
    "Forget key",
    () => {
      clear();
      notice("Provider key removed from Orbit");
    },
    ShieldCheck,
  );
}
