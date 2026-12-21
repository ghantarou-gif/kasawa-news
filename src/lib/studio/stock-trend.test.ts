import assert from "node:assert/strict";
import test from "node:test";
import { normalizeStockPost, postTrendKeyword, postTrendReason } from "./stock-post.ts";
import {
  groupTrendPosts,
  isTrendPost,
  parseTrendSchedule,
  sortTrendPosts,
  trendPosts,
} from "./stock-trend.ts";
import type { StockPost } from "./types.ts";

function post(partial: Record<string, unknown>): StockPost {
  const normalized = normalizeStockPost({ text: "Body", createdAt: "2026-12-21T20:00:59+09:00", ...partial });
  assert.ok(normalized);
  return normalized;
}

test("normalize keeps schedule fields from bot payloads", () => {
  const row = post({
    id: "keep",
    scheduledAt: "2026-12-21T20:00:00+09:00",
    scheduledDate: "2026-12-21",
    scheduledTime: "20:00 JST",
    postOrder: 1,
    isTrend: true,
    isTrendSchedule: true,
    trendKeyword: "Avengers Doomsday / Infinity Vision",
  });
  assert.equal(row.scheduledAt, "2026-12-21T20:00:00+09:00");
  assert.equal(row.scheduledDate, "2026-12-21");
  assert.equal(row.scheduledTime, "20:00 JST");
  assert.equal(row.postOrder, 1);
  assert.equal(row.isTrend, true);
  assert.equal(row.isTrendSchedule, true);
  assert.equal(row.trendKeyword, "Avengers Doomsday / Infinity Vision");
  assert.equal(postTrendKeyword(row), "Avengers Doomsday / Infinity Vision");
  assert.equal(postTrendKeyword(post({ id: "no-keyword" })), "");
});

test("trend reason prefers trendReason and falls back to older aliases", () => {
  assert.equal(
    postTrendReason(
      post({
        id: "reason",
        trendReason: "RT批評41% vs 観客83%の評価割れ＋課金ポストクレジット炎上で米国月曜朝に議論が最も回るため",
        selectionReason: "old",
        whySelected: "older",
      }),
    ),
    "RT批評41% vs 観客83%の評価割れ＋課金ポストクレジット炎上で米国月曜朝に議論が最も回るため",
  );
  assert.equal(postTrendReason(post({ id: "alias", selectionReason: "選定の互換" })), "選定の互換");
  assert.equal(postTrendReason(post({ id: "why", whySelected: "why alias" })), "why alias");
  assert.equal(postTrendReason(post({ id: "none" })), "");
});

test("trend shelf prefers isTrend and still falls back to schedule fields", () => {
  assert.equal(isTrendPost(post({ id: "flag", isTrend: true, category: "日本の食ストーリー" })), true);
  assert.equal(isTrendPost(post({ id: "off", isTrend: false, category: "トレンド投稿", scheduledTime: "20:00 JST" })), false);
  assert.equal(isTrendPost(post({ id: "a", shelf: "trend" })), true);
  assert.equal(isTrendPost(post({ id: "b", isTrendSchedule: true })), true);
  assert.equal(isTrendPost(post({ id: "c", scheduledTime: "20:00 JST" })), true);
  assert.equal(isTrendPost(post({ id: "d", category: "12/21夜〜投稿スケジュール" })), true);
  assert.equal(isTrendPost(post({ id: "e", category: "エンタメ・米国トレンド" })), true);
  assert.equal(isTrendPost(post({ id: "f", category: "日本の食ストーリー" })), false);
  assert.equal(isTrendPost(post({ id: "g", category: "トレンド投稿", isTrendSchedule: false })), false);
});

test("fallback parse reads date, time, and order from existing production fields", () => {
  const first = parseTrendSchedule(
    post({
      id: "p1",
      category: "12/21夜〜投稿スケジュール",
      title: "【#01｜20:00 JST】RDJ奇跡の復活劇",
      scheduledTime: "20:00 JST",
    }),
  );
  assert.equal(first.dateLabel, "12/21(月)");
  assert.equal(first.timeLabel, "20:00 JST");
  assert.equal(first.orderLabel, "#01");

  const midnight = parseTrendSchedule(
    post({
      id: "p2",
      category: "12/21夜〜投稿スケジュール",
      title: "【#08｜24:00 JST】締め",
    }),
  );
  assert.equal(midnight.dateLabel, "12/21(月)");
  assert.equal(midnight.timeLabel, "24:00 JST");
  assert.equal(midnight.orderLabel, "#08");

  const nextMorning = parseTrendSchedule(
    post({
      id: "p3",
      category: "12/21夜〜投稿スケジュール",
      title: "【#09｜翌06:15 JST】朝",
    }),
  );
  assert.equal(nextMorning.dateLabel, "12/22(火)");
  assert.equal(nextMorning.timeLabel, "06:15 JST");
  assert.equal(nextMorning.orderLabel, "#09");
});

test("trend shelf sorts by date, then time, then order", () => {
  const posts = [
    post({
      id: "late",
      category: "12/21夜〜投稿スケジュール",
      title: "【#02｜21:00 JST】二本目",
      scheduledTime: "21:00 JST",
    }),
    post({
      id: "next",
      category: "12/21夜〜投稿スケジュール",
      title: "【#09｜翌06:15 JST】朝",
    }),
    post({
      id: "first",
      category: "12/21夜〜投稿スケジュール",
      title: "【#01｜20:00 JST】一本目",
      scheduledTime: "20:00 JST",
    }),
    post({
      id: "midnight",
      category: "12/21夜〜投稿スケジュール",
      title: "【#08｜24:00 JST】締め",
    }),
  ];
  assert.deepEqual(
    sortTrendPosts(posts).map((item) => item.id),
    ["first", "late", "midnight", "next"],
  );
  assert.deepEqual(
    trendPosts(posts).map((item) => item.id),
    ["first", "late", "midnight", "next"],
  );
  const groups = groupTrendPosts(posts);
  assert.equal(groups.length, 2);
  assert.equal(groups[0]?.dateLabel, "12/21(月)");
  assert.equal(groups[1]?.dateLabel, "12/22(火)");
});
