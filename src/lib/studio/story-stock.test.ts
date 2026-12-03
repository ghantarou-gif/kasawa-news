import assert from "node:assert/strict";
import test from "node:test";
import {
  filterByUse,
  laneCount,
  placementFor,
  postsOnShelf,
  replyShelfNote,
  resolveGenre,
  type StoryLaneId,
} from "./story-stock.ts";
import type { StockPost } from "./types.ts";

function post(partial: Partial<StockPost> & Pick<StockPost, "id">): StockPost {
  return {
    text: partial.id,
    gloss: "",
    templateId: "",
    templateName: "",
    createdAt: "2026-12-01T00:00:00.000Z",
    copiedAt: null,
    lane: "story",
    shelf: "patriot",
    ...partial,
  };
}

const posts = [
  post({ id: "a", shelf: "patriot" }),
  post({ id: "b", shelf: "patriot", copiedAt: "2026-12-02T00:00:00.000Z" }),
  post({ id: "c", shelf: "japan-us" }),
  post({ id: "d", lane: "story", shelf: null }),
  post({ id: "e", lane: "nfl", shelf: "nfl" }),
  post({ id: "f" }),
];
posts[5].lane = null;
posts[5].shelf = null;

test("patriot is the stock shelf opened by genre=patriot", () => {
  assert.deepEqual(resolveGenre("patriot"), { lane: "story", shelf: "patriot" });
  assert.deepEqual(resolveGenre("nfl"), { lane: "nfl" as StoryLaneId, shelf: "all" });
  assert.deepEqual(resolveGenre(undefined), { lane: "story", shelf: "patriot" });
});

test("ask and reply open the reply lane that shows overseas posts", () => {
  assert.deepEqual(resolveGenre("ask"), { lane: "reply", shelf: "all" });
  assert.deepEqual(resolveGenre("reply"), { lane: "reply", shelf: "all" });
});

test("reply intro names the automatic collection times", () => {
  const ja = replyShelfNote("ja");
  assert.match(ja, /9:15/);
  assert.match(ja, /21:15/);
  assert.equal(ja.includes("入っていません"), false);
  const en = replyShelfNote("en");
  assert.match(en, /09:15/);
  assert.match(en, /21:15/);
  assert.match(en, /Unused/);
});

test("shelf counts keep archive out of the themed total", () => {
  assert.equal(postsOnShelf(posts, "story", "patriot").length, 2);
  assert.equal(postsOnShelf(posts, "story", "all").length, 3);
  assert.equal(postsOnShelf(posts, "story", "archive").length, 2);
  assert.equal(laneCount(posts, "story"), 3);
  assert.equal(laneCount(posts, "nfl"), 1);
  assert.equal(filterByUse(postsOnShelf(posts, "story", "patriot"), "unused").length, 1);
  assert.deepEqual(placementFor("nfl", "all"), { lane: "nfl", shelf: "nfl" });
  assert.deepEqual(placementFor("story", "patriot"), { lane: "story", shelf: "patriot" });
});
