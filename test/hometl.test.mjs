import assert from "node:assert/strict";
import { createRequire } from "node:module";
import test from "node:test";

const require = createRequire(import.meta.url);
const core = require("../public/hometl-core.js");

test("syndication token matches the embed formula for a short id", () => {
  assert.equal(core.syndicationToken("20"), "6dq1a2xwd93");
  assert.match(core.syndicationUrl("20"), /id=20/);
  assert.match(core.syndicationUrl("20"), /token=6dq1a2xwd93/);
});

test("parseCapture reads the scroll-bar JSON, bare ids, and status URLs", () => {
  const saved = core.parseCapture(
    JSON.stringify({
      kind: "hometl",
      capturedAt: "2026-12-02T14:19:00.000Z",
      ids: ["20"],
      posts: [{ id: "20", text: "just setting up my twttr" }, { id: "99", text: "second" }],
    }),
  );
  assert.deepEqual(saved.ids, ["20", "99"]);
  assert.equal(saved.snippets["20"], "just setting up my twttr");
  assert.equal(saved.capturedAt, "2026-12-02T14:19:00.000Z");

  assert.deepEqual(core.parseCapture("https://x.com/jack/status/20\nhttps://x.com/jack/status/20/photo/1").ids, [
    "20",
  ]);
  assert.deepEqual(core.parseCapture("20\n1770888775830262034").ids, ["20", "1770888775830262034"]);
  assert.deepEqual(core.parseCapture("").ids, []);
});

test("mergePages keeps the thread and the highest-liked replies", () => {
  const merged = core.mergePages([
    {
      code: 200,
      status: { id: "20", text: "just setting up my twttr", author: { screen_name: "jack", name: "jack" }, likes: 3 },
      thread: [
        { id: "20", text: "just setting up my twttr", author: { screen_name: "jack" }, likes: 3 },
        { id: "21", text: "reply in thread", author: { screen_name: "jack" }, likes: 1 },
      ],
      replies: [
        { id: "a", text: "quiet", likes: 1, author: { screen_name: "a" } },
        { id: "b", text: "loud", likes: 9, author: { screen_name: "b" } },
      ],
    },
    {
      code: 200,
      status: { id: "20", text: "just setting up my twttr" },
      replies: [
        { id: "b", text: "loud", likes: 9, author: { screen_name: "b" } },
        { id: "c", text: "next", likes: 4, author: { screen_name: "c" } },
      ],
    },
  ]);
  assert.equal(merged.status.screenName, "jack");
  assert.deepEqual(
    merged.thread.map((post) => post.id),
    ["20", "21"],
  );
  assert.deepEqual(
    merged.replies.map((post) => post.id),
    ["b", "c", "a"],
  );
  assert.ok(core.coveredIds(merged).includes("21"));
  assert.ok(core.coveredIds(merged).includes("c"));
});

test("formatSeed uses facts and reactions and refuses a verbatim repost", () => {
  const seed = core.formatSeed({
    capturedAt: "2026-12-02T14:19:00.000Z",
    replyLimit: 1,
    items: [
      {
        status: {
          id: "20",
          url: "https://x.com/jack/status/20",
          text: "just setting up my twttr",
          screenName: "jack",
          likes: 10,
          replyCount: 2,
          reposts: null,
          quote: null,
          note: "",
        },
        thread: [
          {
            id: "20",
            url: "https://x.com/jack/status/20",
            text: "just setting up my twttr",
            screenName: "jack",
            likes: 10,
            replyCount: 2,
            reposts: null,
            quote: { id: "5", text: "quoted line", screenName: "ada", likes: null, replyCount: null, reposts: null, quote: null, note: "", url: "" },
            note: "a note",
          },
        ],
        replies: [
          { id: "1", text: "first reaction", screenName: "bee", likes: 8, replyCount: null, reposts: null, quote: null, note: "", url: "" },
          { id: "2", text: "second reaction", screenName: "cee", likes: 1, replyCount: null, reposts: null, quote: null, note: "", url: "" },
        ],
      },
    ],
  });
  assert.match(seed, /そのまま自分の投稿にしない/);
  assert.match(seed, /検索ワードではありません/);
  assert.match(seed, /日本時間/);
  assert.match(seed, /@jack/);
  assert.match(seed, /引用 @ada: quoted line/);
  assert.match(seed, /コミュニティノート: a note/);
  assert.match(seed, /first reaction/);
  assert.doesNotMatch(seed, /second reaction/);
});
