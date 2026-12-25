import assert from "node:assert/strict";
import test from "node:test";
import {
  filterByUse,
  isAgentLane,
  laneCount,
  placementFor,
  postsOnShelf,
  resolveGenre,
  shelfNote,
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

test("bookmark and video are their own shelves", () => {
  assert.deepEqual(resolveGenre("bookmark"), { lane: "bookmark", shelf: "all" });
  assert.deepEqual(resolveGenre("video"), { lane: "video", shelf: "all" });
  assert.equal(isAgentLane("bookmark"), true);
  assert.equal(isAgentLane("video"), true);
  assert.equal(isAgentLane("story"), false);
  assert.equal(shelfNote("bookmark", "all"), "書き直した英語を新しい順に置きます。コピーすると済が付きます。");
  assert.equal(
    shelfNote("video", "all"),
    "推奨の日付・時刻の順です。Xの動画は引用リンクから開き、元ファイルの保存は外部素材だけです。コピーすると済が付きます。",
  );
  assert.equal(shelfNote("story", "patriot"), "22時と18時に2本。1本につき2回書く。");
  assert.equal(postsOnShelf(posts, "bookmark", "all").length, 0);
});
