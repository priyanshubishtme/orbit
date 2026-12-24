export async function tutor(
  p,
  { el, btn, notice, form, response, remember },
  value,
  note,
) {
  const pane = el(p, "details", null, "reading");
  pane.open = !window.orbitDesktop;
  el(pane, "summary", "Local AI · scheduled study");
  const status = el(pane, "small", "Connecting to Orbit server…");
  const api = async (action, args = {}) => {
    const response = await fetch("/assistant", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ action, ...args }),
    });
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
    const answer = el(response, "p");
    answer.setAttribute("role", "status");
    response.hidden = true;
    let currentPrompt;
    const saveReply = btn(response, "Save answer in Notes", () =>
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
        currentPrompt = prompt;
        response.hidden = false;
        saveReply.hidden = true;
        ask.disabled = true;
        answer.textContent = "Thinking on this computer…";
        try {
          answer.textContent = (await api("ask", { prompt })).answer;
          response.scrollIntoView({ block: "nearest" });
          saveReply.hidden = false;
        } catch (e) {
          answer.textContent = e.message;
        } finally {
          ask.disabled = false;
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
