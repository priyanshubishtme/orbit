export async function tutor(
  p,
  { el, btn, notice, form, response, remember, reset, windowSignal },
  value,
  note,
) {
  const pane = el(p, "details", null, "reading");
  pane.open = !window.orbitDesktop;
  el(pane, "summary", "Local AI · scheduled study");
  const status = el(pane, "small", "Connecting to Orbit server…");
  const api = async (action, args = {}, signal, chunk) => {
    const response = await fetch("/assistant", {
      signal,
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...args }),
    });
    if (
      response.headers.get("content-type")?.includes("application/x-ndjson")
    ) {
      const reader = response.body
        .pipeThrough(new TextDecoderStream())
        .getReader();
      let rest = "",
        result;
      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        const rows = (rest + value).split("\n");
        rest = rows.pop();
        for (const row of rows) {
          const data = JSON.parse(row);
          if (data.error) throw Error(data.error);
          if (data.part) chunk(data.part);
          if (data.answer !== undefined) result = data;
        }
      }
      if (!result) throw Error("Local answer interrupted. Try again.");
      return result;
    }
    const data = await response.json();
    if (!response.ok) throw Error(data.error || "Local assistant unavailable");
    return data;
  };
  try {
    let initial = await api("list");
    if (!initial.available) {
      pane.open = true;
      const setup = el(pane, "div", null, "nora-setup");
      el(
        setup,
        "p",
        "Optional · Download Qwen 2.5 0.5B from Hugging Face once (491 MB). Questions run on your CPU. Direct commands work without the model.",
      );
      const bar = el(setup, "progress");
      bar.ariaLabel = "Local model download";
      const row = el(setup, "div", null, "row");
      const start = btn(
        row,
        "Install local AI",
        () => act("installModel"),
        null,
        "primary",
      );
      const cancel = btn(row, "Cancel download", () => act("stopModel"));
      const retry = btn(row, "Check again", () => act("model"));
      let timer, ready;
      async function act(action) {
        clearTimeout(timer);
        start.disabled = cancel.disabled = retry.disabled = true;
        try {
          const result = await api(action);
          if (result.available && !result.busy) return ready();
          const done = Math.floor(result.received / 1e6);
          bar.max = result.size;
          bar.value = result.received;
          start.hidden = !result.size || result.busy;
          bar.hidden = cancel.hidden = !result.busy;
          retry.hidden = !!result.size;
          status.textContent = result.busy
            ? result.phase + " · " + done + " / 491 MB"
            : result.error ||
              (result.size
                ? "Local answers are off."
                : "Restart your updated Orbit server to install Nora here.");
          if (result.busy && pane.isConnected)
            timer = setTimeout(() => act("model"), 850);
        } catch (err) {
          status.textContent = err.message;
          retry.hidden = false;
        } finally {
          start.disabled = cancel.disabled = retry.disabled = false;
        }
      }
      await new Promise((resolve) => {
        ready = resolve;
        act("model");
      });
      if (!pane.isConnected) return;
      setup.remove();
      initial = await api("list");
    }
    status.textContent = "Qwen 0.5B · CPU · Verify answers before using them.";
    const options = el(pane, "div", null, "row nora-models");
    const model = el(options, "select");
    model.ariaLabel = "Local answer model";
    model.add(new Option("Qwen 0.5B · low memory", "light"));
    const big = new Option("Qwen 1.5B · deeper answers", "large");
    big.disabled = true;
    model.add(big);
    const more = btn(options, "Get 1.5B · 1.12 GB", () =>
      upgrade("installLarger"),
    );
    const cancelLarge = btn(options, "Cancel upgrade", () =>
      upgrade("stopLarger"),
    );
    cancelLarge.hidden = more.hidden = true;
    const hint = el(pane, "small");
    let upgradeTimer;
    async function upgrade(action) {
      clearTimeout(upgradeTimer);
      more.disabled = true;
      try {
        const info = await api(action);
        if (info.size !== 1117320736 || !pane.isConnected) return;
        big.disabled = !info.available;
        more.hidden = info.available || info.busy;
        cancelLarge.hidden = !info.busy;
        hint.textContent = info.busy
          ? info.phase +
            " · " +
            Math.floor((info.received * 100) / info.size) +
            "%"
          : info.error ||
            "Large answers need more RAM. Scheduled work always uses the small model.";
        if (info.busy) upgradeTimer = setTimeout(() => upgrade("larger"), 1000);
      } catch {
        hint.textContent = "The larger model is unavailable on this server.";
      } finally {
        more.disabled = false;
      }
    }
    windowSignal?.addEventListener("abort", () => clearTimeout(upgradeTimer), {
      once: true,
    });
    upgrade("larger");
    model.onchange = () => {
      status.textContent =
        "Qwen " +
        (model.value === "large" ? "1.5B" : "0.5B") +
        " · CPU · Verify answers before using them.";
      turns.length = 0;
    };
    const question = el(response, "div", null, "nora-question");
    const answer = el(response, "p");
    const actions = el(response, "div", null, "row nora-actions");
    let controller;
    const stop = btn(actions, "Stop generating", () => controller?.abort());
    stop.hidden = true;
    windowSignal?.addEventListener("abort", () => controller?.abort(), {
      once: true,
    });
    answer.setAttribute("role", "status");
    response.hidden = true;
    let currentPrompt;
    const turns = [];
    const memory = el(
      pane,
      "label",
      "Use the last two local answers for follow-up questions in this window ",
    );
    const keep = el(memory, "input");
    keep.type = "checkbox";
    keep.checked = true;
    keep.onchange = () => {
      turns.length = 0;
    };
    const clear = btn(actions, "Clear chat", () => {
      turns.length = 0;
      currentPrompt = undefined;
      answer.textContent = question.textContent = source.textContent = "";
      response.hidden = true;
      reset();
    });
    const source = el(response, "small");
    const saveReply = btn(actions, "Save answer in Notes", () =>
      note(currentPrompt, answer.textContent),
    );
    answer.style.whiteSpace = "pre-wrap";
    const ask = btn(
      form,
      "Generate locally",
      async () => {
        const prompt = value();
        if (currentPrompt && !saveReply.hidden)
          remember(currentPrompt, answer.textContent);
        currentPrompt = question.textContent = prompt;
        stop.hidden = false;
        controller = new AbortController();
        response.setAttribute("aria-busy", "true");
        response.hidden = false;
        saveReply.hidden = true;
        model.disabled = clear.disabled = ask.disabled = true;
        source.textContent = "";
        answer.textContent = "Thinking on this computer…";
        try {
          const history = keep.checked ? turns.slice() : [];
          let draft = "";
          const { answer: text } = await api(
            "ask",
            { prompt, history, stream: true, large: model.value === "large" },
            controller.signal,
            (part) => {
              draft += part;
              answer.textContent = draft;
            },
          );
          if (!response.isConnected) return;
          answer.textContent = text;
          if (keep.checked && text.trim()) {
            turns.push({
              question: prompt.slice(0, 220),
              answer:
                text.split("\n\nAcademy source · ")[0].trim().slice(0, 420) ||
                text.trim().slice(0, 420),
            });
            if (turns.length > 2) turns.shift();
          }
          source.textContent = history.length
            ? "Read " +
              history.length +
              " recent answer" +
              (history.length > 1 ? "s" : "") +
              " on this PC."
            : "Answered on this PC.";
          response.hidden = false;
          response.scrollIntoView({ block: "nearest" });
          saveReply.hidden = false;
        } catch (e) {
          answer.textContent = controller.signal.aborted
            ? "Generation stopped. Ask another question when you’re ready."
            : e.message;
        } finally {
          controller = null;
          stop.hidden = true;
          response.setAttribute("aria-busy", "false");
          model.disabled = clear.disabled = ask.disabled = false;
        }
      },
      null,
      "primary",
    );
    ask.type = "button";
    el(
      pane,
      "p",
      "Scheduled prompts and latest answers stay on this server, shared across its local profiles. The computer must be awake and the server running. Missed prompts run on return.",
    );
    const plan = el(pane, "div", null, "row");
    const when = el(plan, "input");
    when.type = "datetime-local";
    when.setAttribute("aria-label", "Run at");
    const d = new Date(Date.now() + 120000);
    when.value = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
      .toISOString()
      .slice(0, 16);
    const label = el(plan, "label", "Daily ");
    const daily = el(label, "input");
    daily.type = "checkbox";
    btn(plan, "Schedule", async () =>
      render(
        await api("schedule", {
          prompt: value(),
          daily: daily.checked,
          at: new Date(when.value).getTime(),
        }),
      ),
    );
    const cards = el(pane, "div");
    let prev = "";
    function render({ jobs }) {
      if (JSON.stringify(jobs) === prev) return;
      prev = JSON.stringify(jobs);
      cards.replaceChildren();
      for (const j of jobs) {
        const item = el(cards, "div", null, "reading");
        el(item, "strong", j.prompt);
        el(
          item,
          "p",
          j.next
            ? (j.daily ? "Daily · " : "Once · ") +
                new Date(j.next).toLocaleString()
            : "Completed",
        );
        if (j.error) el(item, "p", j.error);
        if (j.answer) {
          el(item, "small", new Date(j.finished).toLocaleString());
          el(item, "p", j.answer).style.whiteSpace = "pre-wrap";
          btn(item, "Keep in Notes", () => note(j.prompt, j.answer));
        }
        btn(item, "Remove schedule", async () =>
          render(await api("remove", { id: j.id })),
        );
      }
    }
    render(initial);
    const timer = setInterval(async () => {
      if (!pane.isConnected) return clearInterval(timer);
      if (pane.open && !document.hidden)
        try {
          render(await api("list"));
        } catch {
          clearInterval(timer);
          notice("Assistant server disconnected");
        }
    }, 6000);
  } catch (e) {
    status.textContent = "Restart the Orbit server to enable local AI.";
  }
}
