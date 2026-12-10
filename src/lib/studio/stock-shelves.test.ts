import assert from "node:assert/strict";
import test from "node:test";
import { postsForShelf } from "./stock.ts";
import { isStockPathShelf, stockShelves, storyGenres } from "./stock-shelves.ts";
import type { StockPost } from "./types.ts";

const productionShelves = [
  "story",
  "modern",
  "athlete",
  "exec",
  "actor",
  "short",
  "ask",
  "culture",
  "spots",
  "nyan",
  "know",
  "hits",
];

function post(partial: Partial<StockPost> & Pick<StockPost, "id">): StockPost {
  return {
    text: partial.id,
    gloss: "",
    templateId: "",
    templateName: "",
    createdAt: "2026-12-01T00:00:00.000Z",
    copiedAt: null,
    ...partial,
  };
}

test("production shelf ids stay in the live order", () => {
  assert.deepEqual(
    stockShelves.map((shelf) => shelf.id),
    productionShelves,
  );
  assert.equal(isStockPathShelf("ask"), true);
  assert.equal(isStockPathShelf("patriot"), false);
  assert.equal(isStockPathShelf("hits"), false);
  assert.equal(storyGenres.find((genre) => genre.id === "citizen")?.blurb.includes("Carbon 高"), true);
  const short = stockShelves.find((shelf) => shelf.id === "short");
  assert.match(short?.blurb ?? "", /12時に1本を2回出す/);
  assert.match(short?.blurb ?? "", /未使用は16本まで/);
  assert.match(short?.blurb ?? "", /2回目は別の人の目/);
  assert.match(short?.blurb ?? "", /16本ある日は足さない/);
  assert.equal(short?.description.ja.includes("入っていません"), false);
});

test("shelf query keeps ask drafts off the story page", () => {
  const posts = [
    post({ id: "draft", shelf: "ask" }),
    post({ id: "tale", shelf: "patriot" }),
    post({ id: "hit", shelf: "hits" }),
    post({ id: "plain" }),
  ];
  assert.deepEqual(
    postsForShelf(posts, "ask").map((item) => item.id),
    ["draft"],
  );
  assert.deepEqual(
    postsForShelf(posts, "story").map((item) => item.id),
    ["tale", "plain"],
  );
  assert.deepEqual(
    postsForShelf(posts, "hits").map((item) => item.id),
    ["hit"],
  );
});
