import assert from "node:assert/strict";
import test from "node:test";
import { normalizeStockPost } from "./stock-post.ts";
import {
  sortVideoPosts,
  videoCopyText,
  videoDisplayGloss,
  videoDisplayText,
  videoSchedule,
  videoXSource,
} from "./stock-video.ts";
import type { StockPost } from "./types.ts";

function post(partial: Record<string, unknown>): StockPost {
  const normalized = normalizeStockPost({
    text: "Santa just turned Las Vegas into pure cinema.",
    createdAt: "2026-12-25T04:02:00.000Z",
    lane: "video",
    shelf: "video",
    ...partial,
  });
  assert.ok(normalized);
  return normalized;
}

test("X source prefers embed, quote, then source URL and builds /video/1", () => {
  const source = videoXSource(
    post({
      id: "x1",
      sourceUrl: "https://twitter.com/Rainmaker1973/status/2136235485353652523",
      embedUrl: "https://x.com/Rainmaker1973/status/2136235485353652523/video/1",
    }),
  );
  assert.equal(source?.statusUrl, "https://x.com/Rainmaker1973/status/2136235485353652523");
  assert.equal(source?.embedUrl, "https://x.com/Rainmaker1973/status/2136235485353652523/video/1");
});

test("archive.org and direct mp4 sources are not treated as X embeds", () => {
  assert.equal(
    videoXSource(
      post({
        id: "archive",
        sourceUrl: "https://archive.org/details/prelinger-night",
        videoUrl: "https://archive.org/download/prelinger-night/night.mp4",
      }),
    ),
    null,
  );
});

test("schedule reads scheduled fields and falls back to region or gloss", () => {
  const scheduled = videoSchedule(
    post({
      id: "sched",
      scheduledDate: "2026-12-25",
      scheduledTime: "22:00 JST",
    }),
  );
  assert.equal(scheduled?.dateLabel, "12/25(金)");
  assert.equal(scheduled?.timeLabel, "22:00 JST");

  const fromAt = videoSchedule(post({ id: "at", scheduledAt: "2026-12-25T22:00:00+09:00" }));
  assert.equal(fromAt?.dateLabel, "12/25(金)");
  assert.equal(fromAt?.timeLabel, "22:00 JST");

  const fromRegion = videoSchedule(post({ id: "region", region: "推奨 12/25 22:00 JST（動画1B）" }));
  assert.equal(fromRegion?.dateLabel, "12/25(金)");
  assert.equal(fromRegion?.timeLabel, "22:00 JST");
});

test("display text drops repeated X URLs and embed labels", () => {
  const row = post({
    id: "clean",
    text: "Santa just turned Las Vegas into pure cinema.\n\nhttps://x.com/Rainmaker1973/status/2136235485353652523/video/1",
    gloss:
      "【推奨 12/25 22:00 JST】サンタの話。引用元（X埋め込みURL）:\nhttps://x.com/Rainmaker1973/status/2136235485353652523/video/1\n引用元・埋め込みリンク: https://x.com/Rainmaker1973/status/2136235485353652523/video/1",
    sourceUrl: "https://x.com/Rainmaker1973/status/2136235485353652523/video/1",
  });
  assert.equal(videoDisplayText(row), "Santa just turned Las Vegas into pure cinema.");
  assert.equal(videoDisplayGloss(row).includes("https://"), false);
  assert.equal(videoDisplayGloss(row).includes("引用元"), false);
  assert.match(videoCopyText(row), /\/video\/1$/);
});

test("video shelf sorts unused scheduled posts by date and time", () => {
  const posts = [
    post({ id: "late", scheduledDate: "2026-12-25", scheduledTime: "23:00 JST", createdAt: "2026-12-25T01:00:00.000Z" }),
    post({
      id: "done",
      scheduledDate: "2026-12-25",
      scheduledTime: "20:00 JST",
      copiedAt: "2026-12-25T02:00:00.000Z",
    }),
    post({ id: "early", scheduledDate: "2026-12-25", scheduledTime: "22:00 JST", createdAt: "2026-12-25T03:00:00.000Z" }),
    post({ id: "plain", createdAt: "2026-12-25T05:00:00.000Z" }),
  ];
  assert.deepEqual(
    sortVideoPosts(posts).map((item) => item.id),
    ["early", "late", "plain", "done"],
  );
});
