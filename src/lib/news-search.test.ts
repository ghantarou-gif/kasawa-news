import assert from "node:assert/strict";
import test from "node:test";
import { searchNews, toSearchDoc, type SearchDoc } from "./news-search.ts";

function doc(partial: Partial<SearchDoc> & Pick<SearchDoc, "id" | "title">): SearchDoc {
  return {
    excerpt: "",
    body: "",
    source: "BBC",
    publishedAt: "2026-12-01T00:00:00.000Z",
    desks: ["japan"],
    ...partial,
  };
}

test("every word must match, and a headline hit ranks first", () => {
  const docs = [
    doc({
      id: "body",
      title: "国会が開会",
      body: "円安と物価の話が続いた",
      publishedAt: "2026-12-03T00:00:00.000Z",
    }),
    doc({
      id: "title",
      title: "円安が物価を押し上げる",
      publishedAt: "2026-12-02T00:00:00.000Z",
    }),
    doc({
      id: "miss",
      title: "円安だけ",
      publishedAt: "2026-12-04T00:00:00.000Z",
    }),
  ];
  const hits = searchNews(docs, "円安 物価");
  assert.deepEqual(
    hits.map((item) => item.id),
    ["title", "body"],
  );
});

test("full-width latin and case do not hide a headline", () => {
  const docs = [doc({ id: "nhk", title: "ＮＨＫが会見", source: "NHK" })];
  assert.equal(searchNews(docs, "nhk").length, 1);
  assert.equal(searchNews(docs, "   ").length, 0);
});

test("the index keeps the opening of the story and drops the rest", () => {
  const article = toSearchDoc({
    id: "a",
    title: "見出し",
    url: "https://example.com/a",
    excerpt: "要約",
    body: "あ".repeat(2500),
    publishedAt: null,
    source: "BBC",
    sourceId: "bbc-ja",
    desks: ["japan"],
    locales: ["ja"],
    firstSeenAt: "2026-12-01T00:00:00.000Z",
    image: null,
  });
  assert.equal(article.body.length, 2000);
  assert.equal(searchNews([article], "要約").length, 1);
});
