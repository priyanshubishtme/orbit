export function youtubeId(input) {
  if (typeof input !== "string") return null;
  const value = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value;
  let url;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (url.protocol !== "https:" || url.username || url.password || url.port)
    return null;
  const host = url.hostname.toLowerCase();
  let id = null;
  if (host === "youtu.be") id = /^\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  if (
    [
      "youtube.com",
      "www.youtube.com",
      "m.youtube.com",
      "www.youtube-nocookie.com",
    ].includes(host)
  )
    id =
      url.pathname === "/watch"
        ? url.searchParams.get("v")
        : /^\/(?:embed|shorts|live)\/([^/]+)\/?$/.exec(url.pathname)?.[1];
  return /^[A-Za-z0-9_-]{11}$/.test(id || "") ? id : null;
}

export function youtubeStart(input) {
  if (!youtubeId(input)) return 0;
  try {
    const u = new URL(input);
    const raw = u.searchParams.get("t") || u.searchParams.get("start") || "";
    const match = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(raw);
    if (!match) return 0;
    const [, h = 0, m = 0, s = 0] = match;
    const seconds = 3600 * h + 60 * m + Number(s);
    return Number.isSafeInteger(seconds) ? seconds : 0;
  } catch {
    return 0;
  }
}
