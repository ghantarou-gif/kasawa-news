/* Shared by the HomeTL desk and node tests. No network. */
(function (root, factory) {
  var api = factory();
  if (typeof module === "object" && module.exports) module.exports = api;
  root.HomeTLCore = api;
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  var MAX_REPLIES = 60;
  var SEED_REPLIES = 8;

  function syndicationToken(id) {
    return ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
  }

  function syndicationUrl(id) {
    return (
      "https://cdn.syndication.twimg.com/tweet-result?id=" +
      encodeURIComponent(String(id)) +
      "&lang=ja&token=" +
      syndicationToken(id)
    );
  }

  function addId(ids, seen, id) {
    var value = String(id == null ? "" : id).trim();
    if (!/^\d{1,22}$/.test(value) || seen.has(value)) return;
    seen.add(value);
    ids.push(value);
  }

  function fromPosts(list, ids, seen, snippets) {
    if (!Array.isArray(list)) return;
    list.forEach(function (item) {
      if (typeof item === "string" || typeof item === "number") {
        addId(ids, seen, item);
        return;
      }
      if (!item || typeof item !== "object") return;
      var id = item.id || item.id_str || "";
      var key = String(id).trim();
      addId(ids, seen, key);
      var text = typeof item.text === "string" ? item.text.trim() : "";
      if (text && seen.has(key) && !snippets[key]) snippets[key] = text;
    });
  }

  function fromJson(data) {
    var ids = [];
    var seen = new Set();
    var snippets = {};
    var capturedAt = "";
    if (Array.isArray(data)) {
      fromPosts(data, ids, seen, snippets);
    } else if (data && typeof data === "object") {
      if (typeof data.capturedAt === "string") capturedAt = data.capturedAt;
      fromPosts(data.posts, ids, seen, snippets);
      fromPosts(data.ids, ids, seen, snippets);
    }
    return { ids: ids, snippets: snippets, capturedAt: capturedAt };
  }

  function fromText(raw) {
    var ids = [];
    var seen = new Set();
    var re = /status\/(\d{1,22})/g;
    var match;
    while ((match = re.exec(raw))) addId(ids, seen, match[1]);
    if (!ids.length) {
      raw.split(/\s+/).forEach(function (line) {
        addId(ids, seen, line);
      });
    }
    return { ids: ids, snippets: {}, capturedAt: "" };
  }

  function parseCapture(input) {
    var raw = String(input || "").trim();
    if (!raw) return { ids: [], snippets: {}, capturedAt: "" };
    if (raw.charAt(0) === "{" || raw.charAt(0) === "[") {
      try {
        var parsed = fromJson(JSON.parse(raw));
        if (parsed.ids.length) return parsed;
      } catch (error) {
        /* URLs pasted next to broken JSON still count. */
      }
    }
    return fromText(raw);
  }

  function noteText(note) {
    if (!note) return "";
    if (typeof note === "string") return note.trim();
    if (typeof note === "object") {
      if (typeof note.text === "string") return note.text.trim();
      if (typeof note.summary === "string") return note.summary.trim();
    }
    return "";
  }

  function normalizeStatus(raw) {
    if (!raw || typeof raw !== "object") return null;
    var id = raw.id || raw.id_str;
    if (id == null || id === "") return null;
    var author = raw.author || raw.user || null;
    var reply = raw.replying_to && typeof raw.replying_to === "object" ? raw.replying_to : null;
    var quoteRaw = raw.quote && typeof raw.quote === "object" ? raw.quote : null;
    var likes = null;
    if (typeof raw.likes === "number") likes = raw.likes;
    else if (typeof raw.favorite_count === "number") likes = raw.favorite_count;
    var reposts = null;
    if (typeof raw.reposts === "number") reposts = raw.reposts;
    else if (typeof raw.retweets === "number") reposts = raw.retweets;
    return {
      id: String(id),
      url: typeof raw.url === "string" && raw.url ? raw.url.split("?")[0] : "https://x.com/i/status/" + id,
      text: typeof raw.text === "string" ? raw.text : "",
      authorName: author && typeof author.name === "string" ? author.name : "",
      screenName: author && typeof author.screen_name === "string" ? author.screen_name : "",
      likes: likes,
      replyCount: typeof raw.replies === "number" ? raw.replies : null,
      reposts: reposts,
      createdAt: typeof raw.created_at === "string" ? raw.created_at : "",
      replyingTo:
        reply && typeof reply.screen_name === "string"
          ? { screenName: reply.screen_name, status: reply.status ? String(reply.status) : "" }
          : null,
      quote: quoteRaw ? normalizeStatus(quoteRaw) : null,
      note: noteText(raw.community_note),
    };
  }

  function mergePages(pages) {
    var first = null;
    var replies = [];
    var seen = new Set();
    (pages || []).forEach(function (page) {
      if (!page || typeof page !== "object" || !page.status) return;
      if (!first) first = page;
      (page.replies || []).forEach(function (reply) {
        var post = normalizeStatus(reply);
        if (!post || seen.has(post.id)) return;
        seen.add(post.id);
        replies.push(post);
      });
    });
    if (!first) return null;
    var thread = [];
    (first.thread || []).forEach(function (item) {
      var post = normalizeStatus(item);
      if (post) thread.push(post);
    });
    var status = normalizeStatus(first.status);
    if (!thread.length && status) thread.push(status);
    replies.sort(function (a, b) {
      return (b.likes || 0) - (a.likes || 0);
    });
    return {
      status: status,
      thread: thread,
      replies: replies.slice(0, MAX_REPLIES),
    };
  }

  function coveredIds(conversation) {
    var seen = new Set();
    var ids = [];
    function push(id) {
      if (!id || seen.has(id)) return;
      seen.add(id);
      ids.push(id);
    }
    if (!conversation) return ids;
    if (conversation.status) push(conversation.status.id);
    (conversation.thread || []).forEach(function (post) {
      push(post.id);
    });
    (conversation.replies || []).forEach(function (post) {
      push(post.id);
    });
    return ids;
  }

  function formatJst(iso) {
    var date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("ja-JP", {
      timeZone: "Asia/Tokyo",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      hourCycle: "h23",
    }).format(date);
  }

  function oneLine(text) {
    return String(text || "")
      .replace(/\s+/g, " ")
      .trim();
  }

  function who(post) {
    return post && post.screenName ? "@" + post.screenName : "ポスト";
  }

  function metric(post) {
    var bits = [];
    if (post.likes != null) bits.push("いいね " + post.likes);
    if (post.replyCount != null) bits.push("リプ " + post.replyCount);
    if (post.reposts != null) bits.push("リポスト " + post.reposts);
    return bits.join(" · ");
  }

  function formatSeed(payload) {
    var items = payload && Array.isArray(payload.items) ? payload.items : [];
    var limit = payload && payload.replyLimit ? payload.replyLimit : SEED_REPLIES;
    var when = formatJst((payload && payload.capturedAt) || new Date().toISOString());
    var lines = [
      "ホームに並んでいたポストと、そのリプです。検索ワードではありません。",
      "元の文面をそのまま自分の投稿にしない。事実と、リプに見える反応だけを材料にして、別の言い方で書く。",
    ];
    if (when) lines.push("取得: " + when + "（日本時間）");
    lines.push("");
    items.forEach(function (item, index) {
      var thread = item.thread && item.thread.length ? item.thread : [];
      var head = thread[0] || item.status || null;
      if (!head) {
        if (!item.snippet) return;
        lines.push("■ " + (index + 1));
        lines.push(item.snippet);
        lines.push("");
        return;
      }
      var stats = metric(head);
      lines.push("■ " + (index + 1) + " " + who(head) + (stats ? " · " + stats : ""));
      if (head.url) lines.push(head.url);
      if (thread.length > 1) {
        lines.push("スレッド:");
        thread.forEach(function (post, threadIndex) {
          lines.push(threadIndex + 1 + ". " + who(post) + ": " + oneLine(post.text));
        });
      } else {
        lines.push(head.text || item.snippet || "");
      }
      if (head.quote && head.quote.text) {
        lines.push("引用 " + who(head.quote) + ": " + oneLine(head.quote.text));
      }
      if (head.note) lines.push("コミュニティノート: " + oneLine(head.note));
      var replies = (item.replies || []).slice(0, limit);
      if (replies.length) {
        lines.push("反応:");
        replies.forEach(function (post) {
          var like = post.likes != null ? "（いいね " + post.likes + "）" : "";
          lines.push("- " + who(post) + like + ": " + oneLine(post.text));
        });
      }
      lines.push("");
    });
    return lines.join("\n").replace(/\n+$/g, "\n");
  }

  return {
    MAX_REPLIES: MAX_REPLIES,
    SEED_REPLIES: SEED_REPLIES,
    syndicationToken: syndicationToken,
    syndicationUrl: syndicationUrl,
    parseCapture: parseCapture,
    normalizeStatus: normalizeStatus,
    mergePages: mergePages,
    coveredIds: coveredIds,
    formatSeed: formatSeed,
    formatJst: formatJst,
  };
});
