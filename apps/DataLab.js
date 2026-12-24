import "./lab.css";
export function parseCSV(text) {
  const table = [];
  let line = [],
    cell = "",
    quoted = false;
  for (let i = 0; i <= text.length; i++) {
    const ch = text[i];
    if (ch === '"') {
      if (quoted && text[i + 1] === '"') {
        cell += '"';
        i++;
      } else quoted = !quoted;
    } else if (!quoted && (ch === "," || ch === "\n" || ch === undefined)) {
      line.push(cell.trim());
      cell = "";
      if (ch !== ",") {
        if (line.some(Boolean)) table.push(line);
        line = [];
      }
    } else if (ch !== "\r") cell += ch;
  }
  if (
    quoted ||
    table.length < 2 ||
    table.some((r) => r.length !== table[0].length)
  )
    throw Error(
      "Include a header and at least one row, with the same number of fields in each.",
    );
  return table;
}
export default function lab(root, { el, btn, toast }) {
  el(root, "small", "DATA LAB   /   CSV");
  el(root, "h1", "Explore a column");
  const text = el(root, "textarea");
  text.ariaLabel = "CSV data";
  text.maxLength = 250000;
  text.value =
    "topic,minutes,score\nPython,23,60\nSQL,44,75\nCharts,20,62\nModels,55,88\nPython,36,80\nSQL,44,84";
  const tools = el(root, "div", null, "row");
  const file = el(tools, "input");
  file.type = "file";
  file.accept = ".csv,text/csv";
  file.hidden = true;
  btn(tools, "Open CSV", () => file.click());
  btn(tools, "Analyze", analyze, null, "primary");
  const column = el(tools, "select");
  column.ariaLabel = "Numeric column";
  const info = el(root, "small", "Local preview only · up to 250 KB");
  const report = el(root, "div");
  file.onchange = async () => {
    const f = file.files[0];
    file.value = "";
    if (!f) return;
    try {
      if (f.size > 250000) throw Error("Use a CSV up to 250 KB");
      text.value = await f.text();
      analyze();
    } catch (e) {
      toast(e.message);
    }
  };
  text.oninput = () => {
    report.replaceChildren();
    column.hidden = true;
    info.textContent = "Choose Analyze to refresh.";
  };
  function analyze() {
    column.replaceChildren();
    report.replaceChildren();
    column.hidden = true;
    try {
      const [headers, ...rows] = parseCSV(text.value);
      if (headers.length > 256) throw Error("Choose up to 256 columns.");
      const numeric = (v) => v !== "" && Number.isFinite(Number(v));
      headers.forEach((h, i) => {
        if (rows.some((row) => numeric(row[i])))
          column.add(new Option(h || "Column " + (i + 1), i));
      });
      if (!column.length) throw Error("Include at least one numeric column.");
      column.hidden = false;
      column.onchange = () => {
        report.replaceChildren();
        const a = rows
          .map((r) => r[+column.value])
          .filter(numeric)
          .map(Number)
          .sort((x, y) => x - y);
        info.textContent =
          a.length +
          " values · " +
          (rows.length - a.length) +
          " missing or nonnumeric · local only";
        const n = a.length,
          lo = a[0],
          hi = a.at(-1),
          mid = Math.floor(n / 2);
        if (!Number.isFinite(hi - lo))
          return el(
            report,
            "p",
            "Choose a column with a smaller numeric range.",
          );
        const fmt = (x) =>
          x.toLocaleString(undefined, { maximumFractionDigits: 3 });
        const stats = el(report, "div", null, "lab-stats");
        for (const [k, v] of [
          ["Mean", a.reduce((s, x) => s + x / n, 0)],
          ["Median", n % 2 ? a[mid] : a[mid - 1] / 2 + a[mid] / 2],
          ["Min", lo],
          ["Max", hi],
        ]) {
          const item = el(stats, "div");
          el(item, "small", k);
          el(item, "strong", fmt(v));
        }
        const bins = lo === hi ? 1 : Math.min(8, Math.ceil(Math.sqrt(n)));
        const counts = Array(bins).fill(0);
        const width = (hi - lo) / bins;
        for (const v of a)
          counts[
            width ? Math.min(bins - 1, Math.floor((v - lo) / width)) : 0
          ]++;
        el(report, "h3", "Distribution");
        counts.forEach((count, i) => {
          const row = el(report, "div", null, "lab-bar");
          el(
            row,
            "small",
            fmt(lo + i * width) + " – " + fmt(lo + (i + 1) * width),
          );
          el(row, "div").style.width =
            (100 * count) / Math.max(...counts) + "%";
          el(row, "strong", count);
        });
      };
      column.onchange();
    } catch (e) {
      info.textContent = e.message;
    }
  }
  analyze();
}
