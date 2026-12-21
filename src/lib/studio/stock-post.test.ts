import assert from "node:assert/strict";
import test from "node:test";
import { categoryFolders, knownCategoryChoices, postsInCategory } from "./stock-categories.ts";
import {
  normalizeStockPost,
  postCategory,
  postImages,
  postPoints,
  postText,
  postTitle,
  quoteHref,
} from "./stock-post.ts";
import type { StockPost } from "./types.ts";

test("text falls back to body and title falls back to the first line", () => {
  const post = normalizeStockPost({
    id: "p1",
    body: "Quiet trains at dawn.\nNobody is performing.",
    category: "引用バズ短文",
    quoteUrl: "https://x.com/example/status/1234567890123456789",
    points: ["引用して一言足す", "リンクは返信へ"],
    images: [{ url: "https://example.com/a.jpg", credit: "Photo: A", sourceUrl: "https://example.com/a" }],
  });
  assert.ok(post);
  assert.equal(postText(post), "Quiet trains at dawn.\nNobody is performing.");
  assert.equal(postTitle(post), "Quiet trains at dawn.");
  assert.equal(postCategory(post), "引用バズ短文");
  assert.deepEqual(postPoints(post), ["引用して一言足す", "リンクは返信へ"]);
  assert.equal(postImages(post)[0]?.url, "https://example.com/a.jpg");
  assert.equal(quoteHref(post), "https://x.com/example/status/1234567890123456789");
});

test("older src images and string points still render", () => {
  const post = normalizeStockPost({
    id: "p2",
    text: "Hello",
    images: [{ src: "https://example.com/old.jpg", alt: "old" }],
    points: "one line\n- two",
  });
  assert.ok(post);
  assert.equal(postImages(post)[0]?.src, "https://example.com/old.jpg");
  assert.deepEqual(postPoints(post), ["one line", "two"]);
  assert.equal(postCategory(post), "未分類");
});

test("category folders keep known labels and surface unknown ones", () => {
  const posts: StockPost[] = [
    normalizeStockPost({ id: "a", text: "A", category: "日本の食ストーリー" })!,
    normalizeStockPost({ id: "b", text: "B", category: "Xあるある短文" })!,
    normalizeStockPost({ id: "c", text: "C", category: "新しい棚" })!,
    normalizeStockPost({ id: "d", body: "D" })!,
  ];
  const folders = categoryFolders(posts);
  assert.equal(folders.find((folder) => folder.id === "日本の食ストーリー")?.count, 1);
  assert.equal(folders.find((folder) => folder.id === "エンタメ・米国トレンド")?.count, 0);
  assert.equal(folders.find((folder) => folder.id === "新しい棚")?.group, "other");
  assert.equal(
    categoryFolders([
      normalizeStockPost({ id: "sched", text: "S", category: "12/21夜〜投稿スケジュール" })!,
    ]).some((folder) => folder.id === "12/21夜〜投稿スケジュール"),
    false,
  );
  assert.equal(folders.find((folder) => folder.id === "未分類")?.count, 1);
  assert.equal(postsInCategory(posts, "Xあるある短文").map((post) => post.id).join(","), "b");
});

test("move choices always include 未分類", () => {
  const posts: StockPost[] = [normalizeStockPost({ id: "a", text: "A", category: "日本の食ストーリー" })!];
  assert.equal(knownCategoryChoices(posts).includes("未分類"), true);
});
