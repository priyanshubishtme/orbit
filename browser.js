import {
  ArrowLeft,
  ArrowRight,
  RotateCw,
  House,
  Plus,
  X,
  ExternalLink,
  Star,
  NotebookPen,
  Globe,
  BookOpen,
  Play,
  Search,
} from "lucide";
import { youtubeId } from "./youtube.js";
import { lessons } from "./courses.js";
import "./browser.css";

export function destination(value) {
  const s = value.trim();
  if (!s) throw Error("Enter a website or a search term");
  if (/^(site|filetype|inurl|intitle|related|before|after|define):\S/i.test(s))
    return { query: s };
  if (/^[a-z][\w+.-]*:/i.test(s) && !/^https:\/\//i.test(s))
    throw Error("Use an HTTPS address");
  if (!/^https:\/\//i.test(s) && !/^([^\s./]+\.)+[a-z]{2,}(?:[/?#]|$)/i.test(s))
    return { query: s };
  const u = new URL(/^https:/i.test(s) ? s : "https://" + s);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    u.origin === location.origin
  )
    throw Error("Use an external HTTPS address without credentials");
  return { url: u.href };
}

export function browser(
  p,
  { el, btn, launch, me, persist, notice, saved, go, play, note, updatePlayer },
) {
  const tabs = el(p, "div", null, "web-tabs");
  const form = el(p, "form", null, "web-address");
  const tools = el(p, "div", null, "web-actions");
  let surface;
  const list = [];
  let tab;
  function icon(parent, title, fn, shape) {
    const b = btn(parent, "", fn, shape);
    b.title = title;
    b.setAttribute("aria-label", title);
    b.type = "button";
    return b;
  }
  const back = icon(form, "Back", () => move(-1), ArrowLeft);
  const forward = icon(form, "Forward", () => move(1), ArrowRight);
  icon(form, "Reload", () => paint(), RotateCw);
  icon(form, "Home", () => visit({}), House);
  const address = el(form, "input");
  address.type = "search";
  address.placeholder = "Search a topic or enter a website";
  address.setAttribute("aria-label", "Website or search");
  const submit = el(form, "button", "Go", "primary");
  submit.type = "submit";
  form.onsubmit = (e) => {
    e.preventDefault();
    try {
      navigate(address.value);
    } catch (e) {
      notice(e.message);
    }
  };
  btn(
    tools,
    "Bookmark",
    () => {
      const { url } = destination(address.value);
      if (!url) throw Error("Enter an HTTPS page to bookmark");
      if (!saved.includes(url)) saved.unshift(url);
      persist();
      updatePlayer();
      notice("Bookmark saved");
      if (!entry().url && !entry().query) paint();
      else showSaved();
    },
    Star,
  );
  btn(tools, "Favorites", showSaved);
  btn(
    tools,
    "Take notes",
    () => {
      const { url, query } = entry();
      if (url || query)
        note(query || new URL(url).hostname, (url || query) + "\n");
      else launch("Notes");
    },
    NotebookPen,
  );
  btn(
    tools,
    "Open in new tab",
    () => {
      const { url, query } = destination(address.value);
      me.open(url || web(query));
    },
    ExternalLink,
  );
  const entry = () => tab.stack[tab.pos];
  const web = (q) => "https://www.google.com/search?q=" + encodeURIComponent(q);
  function move(n) {
    tab.pos += n;
    paint();
  }
  function visit(page) {
    tab.stack.splice(tab.pos + 1, Infinity, page);
    tab.pos++;
    if (tab.pos > 49) {
      tab.stack.shift();
      tab.pos--;
    }
    paint();
  }
  function navigate(value) {
    const page = destination(value);
    if (page.url && me.siteBlocked(new URL(page.url).hostname)) {
      notice("Daily site limit reached for " + new URL(page.url).hostname);
      return;
    }
    if (page.url && youtubeId(page.url)) return play(page.url);
    if (page.url && new URL(page.url).hostname === "developer.mozilla.org")
      return me.open(page.url);
    if (
      page.url &&
      /^(www\.|m\.)?youtube\.com$/.test(new URL(page.url).hostname)
    ) {
      me.open(page.url);
      return;
    }
    visit(page);
  }
  p.navigate = navigate;
  p.refreshFavorites = () => {
    for (const item of list) {
      const section = item.surface.querySelector(".web-saved");
      if (section) {
        const parent = section.parentElement;
        section.remove();
        favorites(parent);
      }
    }
  };
  // Only record the address opened through Orbit. Frame contents stay private.
  p.site = () => (entry().url ? new URL(entry().url).hostname : null);
  function newTab() {
    tab = { stack: [{}], pos: 0, surface: el(p, "div", null, "web-surface") };
    list.push(tab);
    paint();
    address.focus();
  }
  function strip() {
    tabs.replaceChildren();
    for (const item of list) {
      const { url, query } = item.stack[item.pos];
      const group = el(tabs, "div", null, item === tab ? "chosen" : "");
      btn(
        group,
        query || (url ? new URL(url).hostname : "Start"),
        () => {
          if (item !== tab) {
            tab = item;
            paint(true);
          }
        },
        url ? Globe : query ? Search : House,
      );
      icon(
        group,
        "Close tab",
        () => {
          const i = list.indexOf(item);
          list.splice(i, 1);
          item.surface.remove();
          if (!list.length) return newTab();
          if (item === tab) {
            tab = list[Math.min(i, list.length - 1)];
            paint(true);
          } else strip();
        },
        X,
      );
    }
    icon(tabs, "New tab", newTab, Plus);
    tabs
      .querySelector(".chosen")
      ?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }
  function favorites(parent) {
    const section = el(parent, "div", null, "web-saved");
    el(section, "h2", "Favorites");
    if (!saved.length)
      el(
        section,
        "p",
        "Type a website above and choose Bookmark to keep it here.",
      );
    for (const url of saved) {
      const row = el(section, "div", null, "row entry");
      btn(row, url + " ↗", () => navigate(url), Star);
      btn(row, "Forget", () => {
        const index = saved.indexOf(url);
        if (index >= 0) saved.splice(index, 1);
        persist();
        updatePlayer();
        p.refreshFavorites();
      });
    }
  }
  function showSaved() {
    if (entry().url || entry().query) visit({});
    else paint();
    surface.querySelector(".web-saved")?.scrollIntoView({ block: "nearest" });
  }
  function paint(resume = false) {
    surface = tab.surface;
    for (const item of list) item.surface.hidden = item !== tab;
    const { url, query } = entry();
    strip();
    address.value = url || query || "";
    back.disabled = !tab.pos;
    forward.disabled = tab.pos === tab.stack.length - 1;

    if (resume && (url || query)) return;
    surface.replaceChildren();
    surface.scrollTop = 0;
    if (url) {
      try {
        me.visit(url);
      } catch (e) {
        el(surface, "p", e.message);
        return;
      }
      el(
        surface,
        "small",
        "Some sites block embedded pages. Use Open in new tab for sign-in or if a page is blank.",
        "web-hint",
      );
      const f = el(surface, "iframe");
      f.title = "Website";
      f.sandbox =
        "allow-forms allow-scripts allow-presentation allow-same-origin";
      f.referrerPolicy = "strict-origin-when-cross-origin";
      f.src = url;
      return;
    }
    const page = el(surface, "div", null, "web-home");
    if (query) return results(page, query);
    const hero = el(page, "div", null, "web-hero");
    el(hero, "small", "ORBIT  /  READER");
    el(hero, "h1", "What are you studying?");
    const search = el(hero, "form", null, "web-launch");
    const field = el(search, "input");
    field.placeholder = "Find a topic or paste an address";
    field.setAttribute("aria-label", "Search the reader");
    el(search, "button", "Search", "primary");
    search.onsubmit = (e) => {
      e.preventDefault();
      try {
        navigate(field.value);
      } catch (err) {
        notice(err.message);
      }
    };
    el(
      page,
      "p",
      "Search Academy and Wikipedia here, or open a website by address.",
    );
    const quick = el(page, "div", null, "web-quick");
    btn(quick, "YouTube", () => launch("Player"), Play);
    btn(quick, "Academy", () => launch("Academy"), BookOpen);
    btn(quick, "Python docs", () => navigate("docs.python.org/3/"), Globe);
    btn(
      quick,
      "MDN guides ↗",
      () => navigate("developer.mozilla.org/en-US/docs/Learn_web_development"),
      Globe,
    );
    btn(
      quick,
      "Alpine packages",
      () => navigate("pkgs.alpinelinux.org"),
      Globe,
    );
    btn(
      quick,
      "CodeCrafters ↗",
      () => me.open("https://app.codecrafters.io/catalog"),
      ExternalLink,
    );
    btn(
      quick,
      "DataCamp ↗",
      () => me.open("https://www.datacamp.com/"),
      ExternalLink,
    );
    btn(
      quick,
      "Master.dev ↗",
      () => me.open("https://master.dev/"),
      ExternalLink,
    );
    favorites(page);
  }
  async function results(page, q) {
    el(page, "h1", q);
    const row = el(page, "div", null, "row");
    btn(row, "Search web ↗", () => me.open(web(q)), Search);
    btn(
      row,
      "Search YouTube ↗",
      () =>
        me.open(
          "https://www.youtube.com/results?search_query=" +
            encodeURIComponent(q),
        ),
      Play,
    );
    const hits = lessons
      .filter((l) =>
        [l.course, l.title, l.explanation]
          .join(" ")
          .toLowerCase()
          .includes(q.toLowerCase()),
      )
      .slice(0, 4);
    if (hits.length) el(page, "h2", "In Academy");
    for (const l of hits)
      btn(page, "Day " + l.day + " · " + l.title, () => go(l.day), BookOpen);
    el(page, "h2", "Wikipedia");
    const status = el(page, "p", "Looking up articles…");
    me.visit("https://en.wikipedia.org");
    try {
      const api = new URL("https://en.wikipedia.org/w/api.php");
      api.search = new URLSearchParams({
        action: "opensearch",
        format: "json",
        origin: "*",
        limit: 6,
        search: q,
      });
      const res = await fetch(api, {
        signal: AbortSignal.timeout(10000),
        credentials: "omit",
      });
      if (!res.ok) throw Error();
      const [, titles, , urls] = await res.json();
      if (!page.isConnected) return;
      status.textContent = titles.length
        ? ""
        : "No matches. Try a shorter search.";
      for (const [index, title] of titles.entries())
        btn(page, title, () => navigate(urls[index]), Globe);
    } catch {
      status.textContent =
        "Wikipedia is unavailable. Check your connection or try Search web.";
    }
  }
  newTab();
}
