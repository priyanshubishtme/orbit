import "./lab.css";
export default function cards(root, { initial, store, el, btn, signal }) {
  const deck = initial || [];
  const delays = [1, 3, 7, 14, 30, 60];
  let wake,
    draftQ = "",
    draftA = "";
  signal.addEventListener("abort", () => clearTimeout(wake));
  function show() {
    clearTimeout(wake);
    root.replaceChildren();
    const now = Date.now();
    const due = deck.filter((x) => x.due <= now).sort((a, b) => a.due - b.due);
    el(root, "small", "FLASHCARDS   /   " + due.length + " DUE");
    el(root, "h1", "Recall before you look");
    const pane = el(root, "section", null, "recall");
    const card = due[0];
    if (card) {
      el(pane, "h2", card.front);
      const reveal = btn(pane, "Reveal answer", () => {
        reveal.remove();
        el(pane, "p", card.back);
        const row = el(pane, "div", null, "row");
        function review(days) {
          card.due = Date.now() + (days ? days * 86400000 : 60000);
          card.level = days ? Math.min(card.level + 1, delays.length - 1) : 0;
          store(deck);
          show();
        }
        btn(row, "Again · 1 min", () => review(0));
        const days = delays[card.level];
        btn(
          row,
          "Got it · " + days + (days === 1 ? " day" : " days"),
          () => review(days),
          null,
          "primary",
        );
      });
    } else if (deck.length) {
      const next = deck.reduce((t, c) => Math.min(c.due, t), Infinity);
      el(pane, "h2", "Caught up");
      el(pane, "p", "Next review " + new Date(next).toLocaleString());
      wake = setTimeout(
        show,
        Math.min(2147483647, Math.max(1, next - now + 100)),
      );
    } else
      el(
        pane,
        "p",
        "Add one question you could answer without your notes. Keep the answer short enough to check at a glance.",
      );
    const form = el(root, "form", null, "new-card");
    const q = el(form, "input"),
      a = el(form, "textarea");
    q.value = draftQ;
    a.value = draftA;
    q.oninput = () => (draftQ = q.value);
    a.oninput = () => (draftA = a.value);
    q.required = a.required = true;
    q.maxLength = 300;
    a.maxLength = 1500;
    q.ariaLabel = q.placeholder = "Question";
    a.ariaLabel = a.placeholder = "Answer";
    el(form, "button", "Add card", "primary");
    form.onsubmit = (e) => {
      e.preventDefault();
      if (!q.value.trim() || !a.value.trim()) return;
      draftQ = draftA = "";
      deck.push({
        front: q.value.trim(),
        back: a.value.trim(),
        due: 0,
        level: 0,
      });
      store(deck);
      show();
    };
    const browse = el(root, "details");
    el(browse, "summary", "All cards · " + deck.length);
    for (const c of deck) {
      const row = el(browse, "div", null, "row entry");
      el(row, "strong", c.front);
      btn(row, "Review now", () => {
        c.due = -1;
        store(deck);
        show();
      });
      btn(row, "Remove", () => {
        if (confirm("Remove this card?")) {
          deck.splice(deck.indexOf(c), 1);
          store(deck);
          show();
        }
      });
    }
  }
  show();
}
