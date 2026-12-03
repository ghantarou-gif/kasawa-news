// Read-only recorder for the X timeline currently on screen.
// Each timeline (home For you / Following, search+tab, profile+tab, list, bookmarks, ...)
// has its own ID bucket. Switching the URL or tab never mixes IDs.
// Manual: scroll the page, press 保存 (saves only the current bucket).
// Auto (URL hash #xtl-auto or #foryou-auto): slow human-paced scroll, then saves.
(() => {
  const CAP = 250, STALE_MAX = 5, MAX_MS = 30 * 60 * 1000;
  const STORE = "xtlrec_v1";
  const AUTO_HASH = /#(xtl-auto|foryou-auto)\b/;
  const auto = AUTO_HASH.test(location.hash);
  const RESERVED = new Set([
    "home", "explore", "notifications", "messages", "i", "settings", "compose",
    "search", "login", "signup", "tos", "privacy", "hashtag", "intent", "share",
    "jobs", "about", "download", "oauth", "account", "logout", "following",
    "verified", "connect_people", "flow", "rules", "help", "terms", "security",
    "privacy-policy", "home-loader"
  ]);

  const buckets = new Map(); // key -> Map(id -> screen)
  let page = null;
  let saved = 0, running = false, stale = 0, timer = null, t0 = Date.now();
  let lastStatus = "";

  const tabText = () => {
    const tabs = [...document.querySelectorAll('[role="tab"][aria-selected="true"]')];
    return (tabs.map(t => (t.textContent || "").trim()).find(Boolean) || "");
  };

  const safeSlug = (s, max = 40) => {
    const t = String(s || "")
      .replace(/[^\w\u3040-\u30ff\u3400-\u9fff-]+/g, "_")
      .replace(/^_+|_+$/g, "")
      .slice(0, max);
    return t || "tl";
  };

  const classifyHomeTab = (t) => {
    if (/^(following|フォロー中)$/i.test(t)) return "following";
    if (/^(subscribed|購読中)$/i.test(t)) return "subscribed";
    if (/^(for you|おすすめ)$/i.test(t)) return "foryou";
    if (t) return safeSlug(t, 20).toLowerCase();
    return "";
  };

  const classifySearchTab = (t, f) => {
    if (/^(latest|最新)$/i.test(t) || f === "live") return "latest";
    if (/^(people|ユーザー)$/i.test(t) || f === "user") return "people";
    if (/^(media|メディア)$/i.test(t) || f === "media") return "media";
    if (/^(lists|リスト)$/i.test(t) || f === "list") return "lists";
    return "top";
  };

  const parsePage = (href, selected) => {
    const raw = new URL(href, "https://x.com");
    const host = /twitter\.com$/i.test(raw.hostname) ? "x.com" : raw.hostname;
    let path = raw.pathname || "/";
    if (path.length > 1 && path.endsWith("/")) path = path.slice(0, -1);
    const q = raw.searchParams.get("q") || "";
    const f = raw.searchParams.get("f") || "";
    const t = selected || "";

    if (path === "/home" || path === "" || path === "/") {
      const known = classifyHomeTab(t);
      const ready = !!known;
      const tab = known || "foryou";
      const labels = { foryou: "ホーム おすすめ", following: "ホーム フォロー中", subscribed: "ホーム 購読中" };
      return {
        key: "https://x.com/home?tab=" + tab,
        source_url: "https://x.com/home",
        page_type: "home_" + tab,
        tab,
        slug: tab,
        label: labels[tab] || ("ホーム " + tab),
        ready
      };
    }

    if (path === "/search") {
      const tab = classifySearchTab(t, f);
      const fParam = { latest: "live", people: "user", media: "media", lists: "list" }[tab] || "";
      const su = new URL("https://x.com/search");
      su.searchParams.set("q", q);
      if (fParam) su.searchParams.set("f", fParam);
      const tabLabels = { top: "話題", latest: "最新", people: "ユーザー", media: "メディア", lists: "リスト" };
      return {
        key: su.toString(),
        source_url: su.toString(),
        page_type: "search",
        query: q,
        tab,
        slug: safeSlug(q) + "_" + tab,
        label: '検索 "' + q + '" ' + (tabLabels[tab] || tab),
        ready: true
      };
    }

    if (path === "/i/bookmarks" || path.startsWith("/i/bookmarks/")) {
      const folder = path.slice("/i/bookmarks".length).replace(/^\//, "");
      const slug = folder ? "bookmarks_" + safeSlug(folder) : "bookmarks";
      const source_url = "https://x.com" + path;
      return {
        key: source_url, source_url, page_type: "bookmarks", slug,
        label: folder ? "ブックマーク " + folder : "ブックマーク",
        ready: true
      };
    }

    const listM = path.match(/^\/i\/lists\/(\d+)(?:\/(followers|members))?$/);
    if (listM) {
      const id = listM[1];
      const sub = listM[2] || "posts";
      const source_url = "https://x.com/i/lists/" + id + (sub === "posts" ? "" : "/" + sub);
      return {
        key: source_url, source_url, page_type: "list", list_id: id, tab: sub,
        slug: "list_" + id + (sub === "posts" ? "" : "_" + sub),
        label: "リスト " + id + (sub === "posts" ? "" : " " + sub),
        ready: true
      };
    }

    const hashM = path.match(/^\/hashtag\/([^/]+)$/);
    if (hashM) {
      let tag = hashM[1];
      try { tag = decodeURIComponent(tag); } catch (e) {}
      const source_url = "https://x.com/hashtag/" + hashM[1];
      return {
        key: source_url, source_url, page_type: "hashtag", query: tag,
        slug: "hashtag_" + safeSlug(tag),
        label: "#" + tag,
        ready: true
      };
    }

    const commM = path.match(/^\/i\/communities\/(\d+)/);
    if (commM) {
      const source_url = "https://x.com/i/communities/" + commM[1];
      return {
        key: source_url, source_url, page_type: "community", list_id: commM[1],
        slug: "community_" + commM[1],
        label: "コミュニティ " + commM[1],
        ready: true
      };
    }

    if (path === "/notifications" || path.startsWith("/notifications/")) {
      const sub = path === "/notifications" ? "all" : safeSlug(path.split("/").pop());
      const source_url = "https://x.com" + path;
      const label = (sub === "mentions") ? "通知 メンション" : "通知";
      return {
        key: source_url, source_url, page_type: "notifications", tab: sub,
        slug: "notifications_" + sub, label, ready: true
      };
    }

    if (path === "/explore" || path.startsWith("/explore/")) {
      const source_url = "https://x.com" + path;
      return {
        key: source_url, source_url, page_type: "explore",
        slug: "explore" + (path.length > 8 ? "_" + safeSlug(path.slice(9)) : ""),
        label: "話題を検索", ready: true
      };
    }

    const stM = path.match(/^\/([^/]+)\/status\/(\d+)/);
    if (stM && !RESERVED.has(stM[1].toLowerCase())) {
      const source_url = "https://x.com/" + stM[1] + "/status/" + stM[2];
      return {
        key: source_url, source_url, page_type: "status", user: stM[1],
        slug: safeSlug(stM[1]) + "_" + stM[2],
        label: "@" + stM[1] + " の投稿",
        ready: true
      };
    }

    const profM = path.match(/^\/([^/]+)(?:\/(with_replies|media|likes|highlights|articles|superfollows|affiliates))?$/);
    if (profM && !RESERVED.has(profM[1].toLowerCase())) {
      const user = profM[1];
      const tab = ({
        with_replies: "replies", media: "media", likes: "likes",
        highlights: "highlights", articles: "articles",
        superfollows: "superfollows", affiliates: "affiliates"
      })[profM[2]] || "posts";
      const suffix = {
        posts: "", replies: "/with_replies", media: "/media", likes: "/likes",
        highlights: "/highlights", articles: "/articles",
        superfollows: "/superfollows", affiliates: "/affiliates"
      }[tab] || "";
      const source_url = "https://x.com/" + user + suffix;
      const tabLabels = {
        posts: "投稿", replies: "返信", media: "メディア", likes: "いいね",
        highlights: "ハイライト", articles: "記事"
      };
      return {
        key: source_url, source_url, page_type: "profile", user, tab,
        slug: safeSlug(user) + "_" + tab,
        label: "@" + user + " " + (tabLabels[tab] || tab),
        ready: true
      };
    }

    const source_url = "https://x.com" + path + (q ? ("?q=" + encodeURIComponent(q)) : "");
    return {
      key: source_url, source_url, page_type: "other",
      slug: safeSlug(path.replace(/^\//, "") || "page"),
      label: path, ready: true
    };
  };

  const fileStem = (p) => {
    const type = p.page_type || "other";
    if (type === "search") return "search_" + safeSlug(p.query) + "_" + (p.tab || "top");
    if (type === "profile") return "profile_" + safeSlug(p.user) + "_" + (p.tab || "posts");
    if (type === "list") return "list_" + (p.list_id || p.slug || "list");
    if (type === "hashtag") return "hashtag_" + safeSlug(p.query);
    if (type === "status") return "status_" + safeSlug(p.user);
    if (type === "community") return "community_" + (p.list_id || p.slug || "community");
    if (type === "bookmarks") return (p.slug && p.slug !== "bookmarks") ? p.slug : "bookmarks";
    if (type.startsWith("home_")) return type;
    return type + (p.slug ? "_" + p.slug : "");
  };

  const persist = () => {
    const obj = {};
    for (const [k, m] of buckets) obj[k] = [...m].map(([id, sc]) => [sc, id]);
    try { sessionStorage.setItem(STORE, JSON.stringify(obj)); } catch (e) {}
  };

  const restore = () => {
    try {
      const raw = sessionStorage.getItem(STORE);
      if (!raw) return;
      const obj = JSON.parse(raw);
      for (const [k, arr] of Object.entries(obj)) {
        const m = new Map();
        if (Array.isArray(arr)) for (const row of arr) {
          if (Array.isArray(row) && row.length >= 2) m.set(String(row[1]), row[0]);
        }
        buckets.set(k, m);
      }
    } catch (e) {}
  };

  const currentMap = () => {
    if (!page) return new Map();
    if (!buckets.has(page.key)) buckets.set(page.key, new Map());
    return buckets.get(page.key);
  };

  const switchTo = (next) => {
    const changed = !page || page.key !== next.key;
    if (changed && running) {
      running = false;
      if (timer) { clearTimeout(timer); timer = null; }
      lastStatus = "TL切替のため自動停止";
    }
    page = next;
    return changed;
  };

  const syncPage = () => switchTo(parsePage(location.href, tabText()));

  const scan = () => {
    syncPage();
    if (!page || !page.ready) return 0;
    const ids = currentMap();
    let added = 0;
    document.querySelectorAll('article[data-testid="tweet"]').forEach(a => {
      const tm = a.querySelector('a[href*="/status/"] time');
      const link = tm && tm.closest("a");
      if (!link) return;
      const ad = [...a.querySelectorAll("span")].some(s =>
        ["Ad", "Promoted", "広告", "プロモーション"].includes(s.textContent.trim())
      );
      const m = /^\/([^/]+)\/status\/(\d+)/.exec(link.getAttribute("href") || "");
      if (!m || ad || ids.has(m[2])) return;
      ids.set(m[2], m[1]);
      added++;
    });
    if (added) persist();
    return added;
  };

  const payload = (why) => {
    const ids = currentMap();
    const arr = [...ids].map(([id, sc]) => [sc, id]);
    const d = new Date();
    const body = {
      collected_at: d.toISOString(),
      mode: why,
      source_url: page.source_url,
      page_type: page.page_type
    };
    if (page.query != null && page.query !== undefined && page.page_type !== "profile") {
      if (page.query !== "" || page.page_type === "search" || page.page_type === "hashtag")
        body.query = page.query;
    }
    if (page.user) body.user = page.user;
    if (page.tab) body.tab = page.tab;
    if (page.list_id) body.list_id = page.list_id;
    body.ids = arr;
    return { d, arr, body };
  };

  const save = (why) => {
    syncPage();
    if (!page) { badge("ページを判別できません"); return; }
    const { d, arr, body } = payload(why);
    if (!arr.length) { badge("0件。" + page.label + " をスクロールしてから保存"); return; }
    const p = n => String(n).padStart(2, "0");
    const stamp = d.getFullYear() + "-" + p(d.getMonth() + 1) + "-" + p(d.getDate()) + "_" + p(d.getHours()) + p(d.getMinutes());
    const name = "x_tl_ids_" + fileStem(page) + "_" + stamp + ".json";
    const text = JSON.stringify(body);
    try { navigator.clipboard.writeText(text); } catch (e) {}
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
    a.download = name;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    saved = arr.length;
    lastStatus = "保存 " + arr.length + "件 → " + name;
    badge(lastStatus);
  };

  const box = document.createElement("div");
  box.style.cssText = "position:fixed;right:10px;bottom:10px;z-index:2147483647;background:#000;color:#ffeb3b;font:bold 15px sans-serif;padding:10px 12px;border:2px solid #ffeb3b;border-radius:8px;display:flex;gap:6px;align-items:center;max-width:min(520px,calc(100vw - 24px))";
  const label = document.createElement("span");
  label.style.cssText = "white-space:nowrap;overflow:hidden;text-overflow:ellipsis";
  const mk = (txt, fn) => {
    const b = document.createElement("button");
    b.textContent = txt;
    b.onclick = fn;
    b.style.cssText = "font-size:14px;font-weight:bold;cursor:pointer;background:#ffeb3b;color:#000;border:none;border-radius:6px;padding:4px 10px;flex:none";
    return b;
  };
  const badge = (t) => {
    const who = (page && page.label) ? page.label : "TL";
    label.textContent = who + ": " + t;
    label.title = label.textContent;
  };
  box.append(label, mk("保存", () => save("manual")), mk("自動スクロール", () => startAuto()));
  document.documentElement.appendChild(box);

  function step() {
    if (!running) return;
    const added = scan();
    stale = added ? 0 : stale + 1;
    lastStatus = "";
    badge("自動 " + currentMap().size + "件");
    if (currentMap().size >= CAP || stale >= STALE_MAX || Date.now() - t0 > MAX_MS || !page.ready) {
      running = false;
      save("auto");
      return;
    }
    window.scrollBy({ top: 700 + Math.random() * 400, behavior: "smooth" });
    timer = setTimeout(step, 3000 + Math.random() * 5000);
  }
  function startAuto() {
    if (running) return;
    syncPage();
    running = true;
    stale = 0;
    t0 = Date.now();
    lastStatus = "";
    step();
  }

  const tick = () => {
    const changed = syncPage();
    if (!running) {
      if (page && page.ready) scan();
      if (lastStatus && !changed) badge(lastStatus);
      else if (!page || !page.ready) badge("タブ待機");
      else badge(currentMap().size + "件（手で見るだけでも記録）");
    }
  };

  restore();
  syncPage();
  if (page && page.ready) scan();
  badge(page && page.ready ? (currentMap().size + "件（手で見るだけでも記録）") : "タブ待機");

  setInterval(tick, 1000);
  window.addEventListener("popstate", () => tick());
  window.addEventListener("hashchange", () => tick());
  try {
    if (window.navigation && typeof navigation.addEventListener === "function") {
      navigation.addEventListener("navigate", () => setTimeout(tick, 50));
    }
  } catch (e) {}
  window.addEventListener("pagehide", () => {
    persist();
    if (page && currentMap().size >= 30) save("pagehide");
  });
  if (auto) setTimeout(startAuto, 6000);
})();
