import { parse } from "parse5";
const hidden = new Set([
  "sup",
  "script",
  "style",
  "table",
  "figure",
  "nav",
  "aside",
]);
function plain(node) {
  if (hidden.has(node.tagName)) return "";
  return node.value ?? (node.childNodes || []).map(plain).join("");
}
export async function reference(topic) {
  const query = topic
    .trim()
    .replace(/^(what (is|are)|explain|who is) (an? |the )?/i, "")
    .replace(/\?$/, "")
    .trim();
  if (
    !query ||
    query.length > 100 ||
    /[\\/#:]/.test(query) ||
    query.startsWith(".")
  )
    throw Error("Enter a short article title");
  const title = query[0].toUpperCase() + query.slice(1);
  const url =
    "https://en.wikipedia.org/wiki/" +
    encodeURIComponent(title.replace(/\s+/g, "_"));
  const r = await fetch(url, {
    signal: AbortSignal.timeout(12000),
    redirect: "error",
    headers: {
      "User-Agent":
        "OrbitStudy/1.0 (https://github.com/priyanshubishtme/orbit)",
    },
  });
  if (!r.ok || Number(r.headers.get("content-length")) > 6000000)
    throw Error("Try another article title");
  const dom = parse(await r.text());
  const lines = [];
  function visit(node) {
    if (hidden.has(node.tagName) || lines.length === 4) return;
    if (node.tagName === "p") {
      const text = plain(node).trim();
      if (text.length > 65) lines.push(text);
    } else node.childNodes?.forEach(visit);
  }
  visit(dom);
  if (!lines.length) throw Error("No article introduction found");
  return { url, title, lines };
}
