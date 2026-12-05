import assert from "node:assert/strict";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import test from "node:test";
import { listStock, readStock, saveStock } from "./stock.ts";
import { applyIngest, type IngestOutcome } from "./stock-ingest.ts";
import type { StockPost } from "./types.ts";

const NOW = new Date("2026-12-05T09:00:00.000Z");
const STATUS = "1234567890123456789";
const VIDEO_STATUS = "9876543210987654321";

function bookmark(overrides: Record<string, unknown> = {}) {
  return {
    shelf: "bookmark",
    text: "The quiet hour is the one nobody films.",
    gloss: "誰も撮らない時間の話。",
    sourceUrl: `https://x.com/example/status/${STATUS}`,
    sourceHandle: "@example",
    hooks: ["Nobody films the good hour.", "The city gets honest at 6 a.m.", "Leave the skyline out."],
    ...overrides,
  };
}

function video(overrides: Record<string, unknown> = {}) {
  return {
    shelf: "video",
    text: "A stranger held the door, then went back to his phone.",
    gloss: "ドアを押さえて、何事もなかったように戻る。",
    sourceUrl: `https://twitter.com/example/status/${VIDEO_STATUS}`,
    sourceHandle: "example",
    videoUrl: "https://clips.example.com/clip.mp4",
    videoPoster: "https://clips.example.com/clip.jpg",
    durationSec: 21,
    credit: "Credit: @example",
    likes: 48000,
    likesPerHour: 1600.5,
    region: "海外",
    ...overrides,
  };
}

function ids(outcome: IngestOutcome): string[] {
  return outcome.added.map((post) => post.sourceId ?? "");
}

test("bookmark ingest keeps hooks, credit, and drops a fourth hook", () => {
  const outcome = applyIngest([], [bookmark({ hooks: ["a", "b", "c", "d"], videoUrl: "https://clips.example.com/a.mp4" })], NOW);
  assert.equal(outcome.errors.length, 0);
  assert.equal(outcome.added.length, 1);
  const post = outcome.added[0];
  assert.equal(post.lane, "bookmark");
  assert.equal(post.shelf, "bookmark");
  assert.deepEqual(post.hooks, ["a", "b", "c"]);
  assert.equal(post.sourceHandle, "example");
  assert.equal(post.sourceId, STATUS);
  assert.equal(post.videoUrl, "https://clips.example.com/a.mp4");
  assert.equal(post.copiedAt, null);
});

test("the same status id on x.com and twitter.com is one bookmark", () => {
  const first = applyIngest([], [bookmark()], NOW);
  const again = applyIngest(first.posts, [
    bookmark({
      text: "A different rewrite",
      sourceUrl: `https://twitter.com/other/status/${STATUS}`,
      sourceId: STATUS,
    }),
  ], NOW);
  assert.deepEqual(ids(again), []);
  assert.equal(again.skipped.length, 1);
  assert.equal(again.skipped[0]?.sourceId, STATUS);
  assert.equal(again.posts[0]?.text, "The quiet hour is the one nobody films.");
});

test("a bookmark and a video of the same post can both be stocked", () => {
  const saved = applyIngest([], [bookmark({ sourceUrl: `https://x.com/example/status/${VIDEO_STATUS}` })], NOW);
  const outcome = applyIngest(saved.posts, [video()], NOW);
  assert.equal(outcome.added.length, 1);
  assert.equal(outcome.added[0]?.lane, "video");
  assert.equal(outcome.added[0]?.region, "海外");
  assert.equal(outcome.added[0]?.likesPerHour, 1600.5);
});

test("video shelf rejects a pick without a file, region, or likes", () => {
  const missing = applyIngest([], [video({ videoUrl: undefined, region: "US", likes: -1 })], NOW);
  assert.equal(missing.added.length, 0);
  assert.equal(missing.errors[0]?.message, "video には videoUrl が必要です。");

  const region = applyIngest([], [video({ region: "US" })], NOW);
  assert.equal(region.errors[0]?.message, "region は 海外 か 日本 です。");
});

test("mismatched source id is rejected and the existing list is left as-is", () => {
  const existing: StockPost[] = [];
  const outcome = applyIngest(
    existing,
    [bookmark({ sourceId: "2222222222222222222" })],
    NOW,
  );
  assert.equal(outcome.errors[0]?.message, "sourceId と URL の投稿IDが違います。");
  assert.equal(existing.length, 0);
  assert.equal(outcome.posts, existing);
});

test("ingest writes a bookmark the shelf can read back", async () => {
  const dir = await mkdtemp(path.join(tmpdir(), "stock-ingest-"));
  const previous = process.env.STUDIO_STOCK_FILE;
  process.env.STUDIO_STOCK_FILE = path.join(dir, "studio-stock.json");
  try {
    const first = applyIngest(await readStock(), [
      bookmark({ createdAt: "2026-12-04T00:00:00.000Z" }),
      video({ createdAt: "2026-12-05T00:00:00.000Z", region: "日本" }),
    ]);
    assert.equal(first.added.length, 2);
    await saveStock(first.posts);
    const posts = await listStock();
    assert.deepEqual(
      posts.map((post) => post.lane),
      ["video", "bookmark"],
    );
    assert.equal(posts[1]?.hooks?.length, 3);
    assert.equal(posts[0]?.videoPoster, "https://clips.example.com/clip.jpg");
    assert.equal(posts[0]?.credit, "Credit: @example");

    const duplicate = applyIngest(await readStock(), [bookmark({ text: "should not replace" })]);
    assert.equal(duplicate.added.length, 0);
    assert.equal(duplicate.skipped.length, 1);
    const after = await listStock();
    assert.equal(after.length, 2);
    assert.equal(after.find((post) => post.lane === "bookmark")?.text, bookmark().text);
  } finally {
    if (previous === undefined) delete process.env.STUDIO_STOCK_FILE;
    else process.env.STUDIO_STOCK_FILE = previous;
    await rm(dir, { recursive: true, force: true });
  }
});
