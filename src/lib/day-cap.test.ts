import assert from "node:assert/strict";
import test from "node:test";
import { capDay, currentYahooTopPicks, isYahooTopPick, sortYahooTopPicks } from "./day-cap.ts";
import type { Article } from "./types.ts";

function article(
  partial: Partial<Article> & Pick<Article, "id" | "title" | "source" | "sourceId">,
): Article {
  return {
    url: `https://example.com/${partial.id}`,
    excerpt: "",
    body: "",
    publishedAt: "2026-12-20T01:00:00.000Z",
    desks: ["top"],
    locales: ["ja"],
    firstSeenAt: "2026-12-20T01:00:00.000Z",
    image: null,
    ...partial,
  };
}

test("Yahoo top picks stay even when newer Yahoo category stories fill the daily cap", () => {
  const category = Array.from({ length: 8 }, (_, index) =>
    article({
      id: `yahoo-domestic:${index}`,
      title: `国内 ${index}`,
      source: "Yahoo!ニュース",
      sourceId: "yahoo-domestic",
      publishedAt: `2026-12-20T02:0${index}:00.000Z`,
    }),
  );
  const pick = article({
    id: "yahoo-picks:https://news.yahoo.co.jp/pickup/1",
    title: "関東 積雪の可能性",
    source: "Yahoo!ニュース",
    sourceId: "yahoo-local",
    publishedAt: "2026-12-20T00:10:00.000Z",
    rank: 0,
  });

  const kept = capDay([...category, pick], 8);
  assert.equal(kept.some((item) => item.id === pick.id), true);
  assert.equal(kept.filter((item) => item.source === "Yahoo!ニュース").length, 9);
  assert.equal(isYahooTopPick(pick), true);
});

test("Yahoo top picks keep the feed order", () => {
  const picks = [
    article({
      id: "yahoo-picks:b",
      title: "二番目",
      source: "Yahoo!ニュース",
      sourceId: "yahoo-picks",
      publishedAt: "2026-12-20T03:00:00.000Z",
      rank: 1,
    }),
    article({
      id: "yahoo-picks:a",
      title: "一番目",
      source: "Yahoo!ニュース",
      sourceId: "yahoo-picks",
      publishedAt: "2026-12-20T01:00:00.000Z",
      rank: 0,
    }),
  ];
  assert.deepEqual(
    sortYahooTopPicks(picks).map((item) => item.title),
    ["一番目", "二番目"],
  );
});

test("only picks from the latest feed stay in the current list", () => {
  const current = article({
    id: "yahoo-picks:now",
    title: "いまの主要",
    source: "Yahoo!ニュース",
    sourceId: "yahoo-picks",
    rank: 0,
  });
  const stale = article({
    id: "yahoo-picks:old",
    title: "さっきの主要",
    source: "Yahoo!ニュース",
    sourceId: "yahoo-picks",
  });
  assert.deepEqual(
    currentYahooTopPicks([stale, current]).map((item) => item.title),
    ["いまの主要"],
  );
});
