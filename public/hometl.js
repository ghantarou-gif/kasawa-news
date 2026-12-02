// ==UserScript==
// @name         NyanChu HomeTL
// @namespace    nyanchu
// @version      1
// @description  ホームをスクロールするだけでポストIDをJSONにする
// @match        https://x.com/*
// @match        https://twitter.com/*
// @run-at       document-idle
// @grant        none
// ==/UserScript==
(function () {
  var hostName = location.hostname;
  if (!/(^|\.)x\.com$/.test(hostName) && !/(^|\.)twitter\.com$/.test(hostName)) {
    if (typeof alert === "function") alert("x.com/home を開いてから押してください");
    return;
  }
  if (typeof window.__nyanchuHomeTlStop === "function") window.__nyanchuHomeTlStop();

  var KEY = "nyanchu-hometl-capture";
  var posts = {};
  try {
    var saved = JSON.parse(localStorage.getItem(KEY) || "{}");
    if (saved && typeof saved === "object" && !Array.isArray(saved)) posts = saved;
  } catch (error) {
    posts = {};
  }

  var host = document.createElement("div");
  host.id = "nyanchu-hometl-host";
  host.style.cssText =
    "position:fixed;top:72px;left:50%;transform:translateX(-50%);z-index:2147483647;width:min(640px,calc(100vw - 16px));";
  var shadow = host.attachShadow({ mode: "open" });
  shadow.innerHTML =
    "<style>" +
    ":host{all:initial;}" +
    ".bar{display:flex;align-items:center;gap:8px;box-sizing:border-box;padding:6px 10px;background:#3a3114;color:#ffe58a;font:700 13px/1.2 -apple-system,BlinkMacSystemFont,'Hiragino Sans','Noto Sans JP',sans-serif;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.45);}" +
    ".count{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;}" +
    "button{cursor:pointer;font:700 12px/1 -apple-system,BlinkMacSystemFont,'Hiragino Sans',sans-serif;}" +
    ".save{background:#14120c;color:#ffe58a;border:1px solid #ffe58a;border-radius:999px;padding:6px 12px;}" +
    ".auto{background:#f0c14a;color:#1a1404;border:0;border-radius:999px;padding:6px 12px;}" +
    ".auto.on{background:#ffe7a3;}" +
    ".clear{background:transparent;color:#ffe58a;border:0;padding:0 2px;font-size:16px;line-height:1;}" +
    ".toast{margin-top:6px;color:#ffe58a;font:12px/1.3 -apple-system,sans-serif;text-align:right;text-shadow:0 1px 2px #000;}" +
    "</style>" +
    "<div class='bar'>" +
    "<span class='count'></span>" +
    "<button type='button' class='save'>保存</button>" +
    "<button type='button' class='auto'>自動スクロール</button>" +
    "<button type='button' class='clear' title='記録を消す'>×</button>" +
    "</div>" +
    "<div class='toast'></div>";
  document.documentElement.appendChild(host);

  var count = shadow.querySelector(".count");
  var saveBtn = shadow.querySelector(".save");
  var autoBtn = shadow.querySelector(".auto");
  var clearBtn = shadow.querySelector(".clear");
  var toast = shadow.querySelector(".toast");
  var scrolling = false;
  var scrollTimer = null;
  var harvestTimer = null;
  var watchTimer = null;
  var toastTimer = null;

  function onHome() {
    return location.pathname === "/home" || location.pathname === "/home/";
  }

  function persist() {
    try {
      localStorage.setItem(KEY, JSON.stringify(posts));
    } catch (error) {
      /* The in-memory list still saves as a download. */
    }
  }

  function renderCount() {
    var total = Object.keys(posts).length;
    count.textContent = "HomeTL: " + total + "件 (手で見るだけでも記録)";
  }

  function say(message) {
    toast.textContent = message;
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = setTimeout(function () {
      toast.textContent = "";
    }, 2500);
  }

  function outerStatus(article) {
    var quote = article.querySelector('[data-testid="quoteTweet"]');
    var links = article.querySelectorAll('a[href*="/status/"]');
    for (var i = 0; i < links.length; i++) {
      var link = links[i];
      if (quote && quote.contains(link)) continue;
      if (!link.querySelector("time")) continue;
      var href = link.getAttribute("href") || "";
      var match = href.match(/\/status\/(\d+)/);
      if (!match) continue;
      var url = "";
      try {
        url = new URL(href, location.origin).href.split("?")[0];
      } catch (error) {
        url = "";
      }
      return { id: match[1], url: url };
    }
    return null;
  }

  function articleText(article) {
    var quote = article.querySelector('[data-testid="quoteTweet"]');
    var nodes = article.querySelectorAll('[data-testid="tweetText"]');
    for (var i = 0; i < nodes.length; i++) {
      if (quote && quote.contains(nodes[i])) continue;
      return (nodes[i].innerText || "").trim();
    }
    return "";
  }

  function harvest() {
    if (!onHome()) return;
    var root = document.querySelector('[data-testid="primaryColumn"]') || document.body;
    var articles = root.querySelectorAll("article");
    var changed = false;
    articles.forEach(function (article) {
      if (article.closest('[data-testid="placementTracking"]')) return;
      var found = outerStatus(article);
      if (!found) return;
      var text = articleText(article);
      var prev = posts[found.id];
      if (!prev) {
        posts[found.id] = { id: found.id, url: found.url, text: text, at: Date.now() };
        changed = true;
      } else if (text && text.length > (prev.text || "").length) {
        prev.text = text;
        if (found.url) prev.url = found.url;
        changed = true;
      }
    });
    if (changed) persist();
    renderCount();
  }

  function scheduleHarvest() {
    if (harvestTimer) return;
    harvestTimer = setTimeout(function () {
      harvestTimer = null;
      harvest();
    }, 200);
  }

  function scrollOnce() {
    window.scrollBy(0, 800);
    var node = document.querySelector('[data-testid="primaryColumn"]');
    while (node && node !== document.body) {
      if (node.scrollHeight > node.clientHeight + 80) {
        node.scrollTop += 800;
        break;
      }
      node = node.parentElement;
    }
    setTimeout(harvest, 350);
  }

  function setScrolling(on) {
    scrolling = on;
    autoBtn.textContent = on ? "停止" : "自動スクロール";
    autoBtn.classList.toggle("on", on);
    if (scrollTimer) clearInterval(scrollTimer);
    scrollTimer = null;
    if (!on) return;
    scrollOnce();
    scrollTimer = setInterval(function () {
      if (!onHome() || document.hidden) return;
      scrollOnce();
    }, 1100);
  }

  function download() {
    var list = Object.keys(posts).map(function (id) {
      return posts[id];
    });
    var payload = {
      kind: "hometl",
      capturedAt: new Date().toISOString(),
      count: list.length,
      ids: list.map(function (post) {
        return post.id;
      }),
      posts: list,
    };
    var json = JSON.stringify(payload, null, 2);
    var blob = new Blob([json], { type: "application/json" });
    var link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = "hometl-" + list.length + ".json";
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(function () {
      URL.revokeObjectURL(link.href);
    }, 1500);
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(json).catch(function () {});
    }
    say(list.length + "件を保存した");
  }

  saveBtn.addEventListener("click", download);
  autoBtn.addEventListener("click", function () {
    setScrolling(!scrolling);
  });
  clearBtn.addEventListener("click", function () {
    if (!Object.keys(posts).length) return;
    if (!window.confirm("記録したIDを消しますか？")) return;
    posts = {};
    persist();
    renderCount();
    say("消した");
  });

  var observer = new MutationObserver(scheduleHarvest);
  if (document.body) observer.observe(document.body, { childList: true, subtree: true });
  document.addEventListener("scroll", scheduleHarvest, true);
  function onWheel(event) {
    if (scrolling && event.deltaY < 0) setScrolling(false);
  }
  window.addEventListener("wheel", onWheel, { passive: true, capture: true });

  function sync() {
    var home = onHome();
    host.style.display = home ? "block" : "none";
    if (!home && scrolling) setScrolling(false);
    if (home) scheduleHarvest();
  }
  watchTimer = setInterval(sync, 700);
  renderCount();
  sync();

  window.__nyanchuHomeTlStop = function () {
    observer.disconnect();
    document.removeEventListener("scroll", scheduleHarvest, true);
    window.removeEventListener("wheel", onWheel, true);
    if (watchTimer) clearInterval(watchTimer);
    if (harvestTimer) clearTimeout(harvestTimer);
    setScrolling(false);
    host.remove();
    window.__nyanchuHomeTlStop = null;
  };
})();
