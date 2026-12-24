import { save, request } from "./machine.js";

const file = "portfolio.html";
const starter = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Project journal</title>
  <style>
    body { margin: 5%; font: 1rem/1.6 system-ui; color: #172440; background: #edf3fb }
    main { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem }
    article { border-radius: 1rem; padding: 1.25rem; background: white }
    /* Add a breakpoint for narrow screens here. */
  </style>
</head>
<body>
  <!-- Introduce yourself with an h1. -->
  <main>
    <!-- Add two project cards here. -->
  </main>
</body>
</html>`;

// Test the saved artifact in the guest. Never execute the student's markup.
const checks = String.raw`python3 -I - <<'PY'
from html.parser import HTMLParser
import re
from pathlib import Path
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.tags=[]
        self.text={}
        self.stack=[]
        self.cards=[]
        self.viewport=False
    def handle_starttag(self,tag,attrs):
        self.tags.append(tag)
        if tag=="meta" and dict(attrs).get("name")=="viewport":
            self.viewport="width=device-width" in (dict(attrs).get("content") or "")
        if tag=="article" and "main" in self.stack:
            self.cards.append({})
        if tag in ("title","main","article","style","h1","h2","p"):
            self.stack.append(tag)
    def handle_endtag(self,tag):
        if tag in self.stack:
            self.stack=self.stack[:len(self.stack)-1-self.stack[::-1].index(tag)]
    def handle_data(self,text):
        if not self.stack or not text.strip(): return
        tag=self.stack[-1]
        self.text[tag]=self.text.get(tag,"")+text
        if "article" in self.stack and self.cards:
            card=self.cards[-1]
            card[tag]=card.get(tag,"")+text.strip()
page=Page()
page.feed(Path("portfolio.html").read_text())
css=re.sub(r"/\*.*?\*/","",page.text.get("style",""),flags=re.S).lower()
checks=[
 (page.text.get("title") and page.tags.count("h1")==1 and page.text.get("h1"),"A title and one visible h1"),
 (len(page.cards)>=2 and all(c.get("h2") and c.get("p") for c in page.cards),"Two articles inside main, each with an h2 and a paragraph"),
 (len({c.get("h2") for c in page.cards})>=2,"Different project headings"),
 (page.viewport and re.search(r"display\s*:\s*grid\b",css) and re.search(r"@media\s*\(\s*max-width\s*:\s*\d+px\s*\)\s*{\s*main\s*{[^}]*grid-template-columns\s*:\s*1fr\s*[;}]",css),"Viewport and a max-width rule switching main to one column"),
]
for ok,name in checks: print(("Passed" if ok else "Try again")+" · "+name)
raise SystemExit(0 if all(ok for ok,_ in checks) else 1)
PY`;

export function portfolio(panel, { state, el, btn, edit, windows, persist }) {
  const card = el(panel, "details", null, "portfolio-lab");
  const heading = el(card, "summary");
  const caption = () =>
    (heading.textContent =
      "Build a responsive portfolio" +
      (state.portfolioPassed ? " · Passed" : ""));
  caption();
  el(
    card,
    "p",
    "A heading gives a reader a way to scan your work. An article groups a project with its result. CSS Grid puts the same cards side by side on a wide screen or in one column on a phone.",
  );
  el(
    card,
    "pre",
    "<article>\n  <h2>Log reader</h2>\n  <p>I grouped errors by day to find outages.</p>\n</article>",
  );
  el(
    card,
    "p",
    "Give the page a title and one h1. Inside main, write two articles with different h2 headings and a paragraph each. Add a max-width media query in pixels that switches main to one column.",
  );
  const hint = el(card, "details");
  el(hint, "summary", "Show a CSS hint");
  el(
    hint,
    "pre",
    "@media (max-width: 600px) {\n  main { grid-template-columns: 1fr; }\n}",
  );
  el(
    card,
    "p",
    "Try Phone and Laptop in Live HTML preview. Save the file before checking. Linux checks structure and the CSS pattern. Verify the layout yourself.",
  );
  const row = el(card, "div", null, "row");
  btn(row, "Edit portfolio.html", () => edit(file, starter));
  const result = el(card, "output");
  result.role = "status";
  const run = btn(
    row,
    "Check portfolio in Linux",
    async () => {
      if (
        windows.get("Editor")?.panel.dirty &&
        document.querySelector("#Editor input").value === file
      )
        throw Error("Save your portfolio first.");
      run.disabled = true;
      result.textContent = "Checking the saved page…";
      try {
        if (!Object.hasOwn(await save(), file))
          throw Error("Save portfolio.html in Editor first.");
        const [code, text] = await request("test", checks);
        state.portfolioPassed = code === 0;
        caption();
        persist();
        result.textContent =
          text +
          (code === 0
            ? "\nOpen Editor → Add as app to keep your portfolio in Launcher."
            : "");
      } catch (e) {
        result.textContent = e.message;
      } finally {
        run.disabled = false;
      }
    },
    null,
    "primary",
  );
}
