import assert from "node:assert/strict";
import test from "node:test";
import {
  XApiError,
  classifyReply,
  countableReplies,
  isCandidatePost,
  isExcludedAccount,
  memberCollectLimit,
  normalizeReplies,
  normalizeSearchBody,
  pickCandidates,
  readBuzzConfig,
  recentPostQuery,
  runCollect,
  scoreReplies,
  searchStartTime,
  type BuzzConfig,
  type OverseasState,
  type RawAuthor,
  type RawPost,
  type RawReply,
} from "./overseas-rules.ts";

const NOW = new Date("2026-12-03T12:00:00.000Z");

function config(overrides: Partial<BuzzConfig> = {}): BuzzConfig {
  return {
    minLikes: 5000,
    maxAgeDays: 7,
    minEnglishRatio: 0.3,
    minReplies: 8,
    minEnglishReplies: 3,
    replySample: 40,
    maxFollowers: 500_000,
    maxCandidates: 8,
    excludeHandles: [],
    ...overrides,
  };
}

function author(overrides: Partial<RawAuthor> = {}): RawAuthor {
  return {
    id: "u1",
    username: "smalljp",
    name: "小さな太郎",
    description: "日常",
    location: "大阪",
    followers: 800,
    verifiedType: "blue",
    ...overrides,
  };
}

function post(overrides: Partial<RawPost> = {}): RawPost {
  return {
    id: "p1",
    text: "これは日本語の投稿です。海外の人にも届いてほしい。",
    createdAt: "2026-12-02T00:00:00.000Z",
    author: author(),
    likes: 8000,
    reposts: 400,
    replies: 90,
    impressions: 120000,
    thumbnailUrl: null,
    ...overrides,
  };
}

function reply(id: string, lang: string, text: string, authorId = "other"): RawReply {
  return { id, text, lang, authorId, username: `user${id}`, name: `User ${id}` };
}

function englishBatch(count: number, english: number): RawReply[] {
  return Array.from({ length: count }, (_, index) =>
    reply(
      `r${index}`,
      index < english ? "en" : "ja",
      index < english ? "This is an English reply from overseas." : "これは日本語の返信です。",
      `someone${index}`,
    ),
  );
}

test("defaults and env overrides", () => {
  const defaults = readBuzzConfig({});
  assert.equal(defaults.minLikes, 5000);
  assert.equal(defaults.maxAgeDays, 3650);
  assert.equal(defaults.minEnglishRatio, 0.3);
  assert.equal(defaults.maxFollowers, 500_000);
  const custom = readBuzzConfig({
    X_BUZZ_MIN_LIKES: "8000",
    X_BUZZ_MAX_AGE_DAYS: "14",
    X_BUZZ_MIN_EN_RATIO: "30",
    X_BUZZ_EXCLUDE_HANDLES: "@Foo, BAR",
    X_BUZZ_MAX_FOLLOWERS: "0",
  });
  assert.equal(custom.minLikes, 8000);
  assert.equal(custom.maxAgeDays, 14);
  assert.equal(custom.minEnglishRatio, 0.3);
  assert.equal(custom.maxFollowers, 0);
  assert.deepEqual(custom.excludeHandles, ["foo", "bar"]);
  assert.equal(readBuzzConfig({ X_BUZZ_MIN_EN_RATIO: "nope" }).minEnglishRatio, 0.3);
});

test("a member click checks at most three posts and never above the run cap", () => {
  assert.equal(memberCollectLimit(undefined, 8), 3);
  assert.equal(memberCollectLimit(3, 8), 3);
  assert.equal(memberCollectLimit(20, 8), 3);
  assert.equal(memberCollectLimit(3, 1), 1);
  assert.equal(memberCollectLimit(0, 8), 1);
});

test("search window covers about ten years", () => {
  assert.equal(recentPostQuery(5000), "lang:ja -is:retweet -is:reply min_faves:5000");
  const start = Date.parse(searchStartTime(NOW, 3650));
  const span = NOW.getTime() - start;
  assert.ok(span > 9.5 * 365 * 24 * 60 * 60 * 1000);
  assert.ok(span < 10.5 * 365 * 24 * 60 * 60 * 1000);
});

test("excludes media, companies, and huge accounts", () => {
  const rules = config();
  assert.equal(isExcludedAccount(author({ username: "NHK_News" }), rules), true);
  assert.equal(isExcludedAccount(author({ verifiedType: "business" }), rules), true);
  assert.equal(isExcludedAccount(author({ verifiedType: "government" }), rules), true);
  assert.equal(isExcludedAccount(author({ followers: 600_000 }), rules), true);
  assert.equal(
    isExcludedAccount(author({ followers: 600_000 }), config({ maxFollowers: 0 })),
    false,
  );
  assert.equal(
    isExcludedAccount(
      author({ description: "新聞社の公式アカウントです", followers: 25_000 }),
      rules,
    ),
    true,
  );
  assert.equal(
    isExcludedAccount(author({ description: "公式アカウント", followers: 100 }), rules),
    false,
  );
  assert.equal(
    isExcludedAccount(author({ username: "Friend" }), config({ excludeHandles: ["friend"] })),
    true,
  );
  assert.equal(isExcludedAccount(author(), rules), false);
});

test("candidate needs kana, likes, and a recent time", () => {
  const rules = config();
  assert.equal(isCandidatePost(post(), rules, NOW), true);
  assert.equal(isCandidatePost(post({ likes: 4999 }), rules, NOW), false);
  assert.equal(isCandidatePost(post({ text: "hello world only" }), rules, NOW), false);
  assert.equal(isCandidatePost(post({ createdAt: "2026-11-01T00:00:00.000Z" }), rules, NOW), false);
  assert.equal(isCandidatePost(post({ author: author({ username: "nhk" }) }), rules, NOW), false);
});

test("reply language falls back when X has no language", () => {
  assert.equal(classifyReply("Hello there friends", "en"), "en");
  assert.equal(classifyReply("これは日本語です", "ja"), "ja");
  assert.equal(classifyReply("What a wonderful country this is", "und"), "en");
  assert.equal(classifyReply("ほんとうにすごいですね", ""), "ja");
  assert.equal(classifyReply("hola amigo", "es"), "other");
});

test("english ratio ignores the author and link-only replies", () => {
  const replies = countableReplies(
    [
      reply("1", "en", "https://example.com"),
      reply("1", "en", "Same reply twice from abroad."),
      reply("2", "ja", "本人です", "u1"),
      ...englishBatch(10, 4).slice(1),
    ],
    "u1",
  );
  const score = scoreReplies(replies);
  assert.equal(score.samples.length <= 5, true);
  assert.equal(score.samples.every((sample) => sample.text.includes("English") || sample.text.includes("abroad")), true);
  assert.ok(score.ratio > 0);
  assert.equal(score.samples.length, Math.min(5, score.english));
});

test("normalize keeps long text, thumbs, and drops posts without an author", () => {
  const posts = normalizeSearchBody({
    data: [
      {
        id: "10",
        text: "短い",
        note_tweet: { text: "これは長い日本語の本文です。続きがあります。" },
        created_at: "2026-12-02T00:00:00.000Z",
        author_id: "9",
        public_metrics: { like_count: 9000, retweet_count: 10, reply_count: 4 },
        attachments: { media_keys: ["m1"] },
      },
      {
        id: "11",
        text: "著者がいない投稿です。",
        created_at: "2026-12-02T00:00:00.000Z",
        author_id: "missing",
      },
    ],
    includes: {
      users: [
        {
          id: "9",
          username: "smalljp",
          name: "太郎",
          description: "",
          location: "",
          verified_type: "none",
          public_metrics: { followers_count: 100 },
        },
      ],
      media: [
        { media_key: "m1", type: "video", preview_image_url: "https://pbs.twimg.com/amplify/x.jpg" },
      ],
    },
  });
  assert.equal(posts.length, 1);
  assert.equal(posts[0].text.startsWith("これは長い"), true);
  assert.equal(posts[0].impressions, null);
  assert.equal(posts[0].thumbnailUrl, "https://pbs.twimg.com/amplify/x.jpg");
  assert.equal(posts[0].author.followers, 100);

  const replies = normalizeReplies({
    data: [{ id: "r", text: "Nice post", lang: "en", author_id: "3" }],
    includes: { users: [{ id: "3", username: "amy", name: "Amy" }] },
  });
  assert.equal(replies[0].username, "amy");
});

test("pick mixes small accounts that outperformed with the biggest posts", () => {
  const small = post({
    id: "small",
    likes: 6000,
    author: author({ followers: 100 }),
  });
  const big = post({
    id: "big",
    likes: 100_000,
    author: author({ id: "u2", username: "mid", followers: 400_000 }),
  });
  const mid = post({
    id: "mid",
    likes: 20_000,
    author: author({ id: "u3", username: "other", followers: 50_000 }),
  });
  const picked = pickCandidates([big, mid, small], 2).map((item) => item.id);
  assert.deepEqual(picked, ["small", "big"]);
});

test("collect stores passing posts, skips weak reply sections, and does not recheck them", async () => {
  const calls: string[] = [];
  const passing = post({ id: "pass" });
  const weak = post({ id: "weak", author: author({ id: "u2", username: "weak" }) });
  const state: OverseasState = { updatedAt: null, posts: [], skipped: [] };
  const first = await runCollect({
    config: config(),
    state,
    now: NOW,
    limit: 4,
    search: async () => [passing, weak, post({ author: author({ username: "nhk" }), id: "media" })],
    replies: async (id) => {
      calls.push(id);
      if (id === "pass") return englishBatch(10, 4);
      return englishBatch(10, 1);
    },
  });
  assert.deepEqual(calls, ["pass", "weak"]);
  assert.equal(first.report.added, 1);
  assert.equal(first.report.passedOver, 1);
  assert.equal(first.state.posts.length, 1);
  assert.equal(first.state.posts[0].id, "pass");
  assert.equal(first.state.posts[0].sampleReplies.length, 4);
  assert.ok(first.state.posts[0].englishReplyRatio >= 0.3);
  assert.equal(first.state.posts[0].likesPerFollower, 10);
  assert.equal(first.state.posts[0].url, "https://x.com/smalljp/status/pass");

  const second = await runCollect({
    config: config(),
    state: first.state,
    now: new Date(NOW.getTime() + 60 * 60 * 1000),
    limit: 4,
    search: async () => [
      post({ id: "pass", likes: 9000 }),
      weak,
    ],
    replies: async () => {
      throw new Error("should not refetch");
    },
  });
  assert.equal(second.report.checked, 0);
  assert.equal(second.state.posts[0].likes, 9000);
  assert.equal(second.state.posts[0].sampleReplies.length, 4);
});

test("a rate limit keeps posts already accepted in the same run", async () => {
  const result = await runCollect({
    config: config(),
    state: { updatedAt: null, posts: [], skipped: [] },
    now: NOW,
    limit: 4,
    search: async () => [
      post({ id: "first" }),
      post({ id: "second", author: author({ id: "u9", username: "next" }) }),
    ],
    replies: async (id) => {
      if (id === "second") throw new XApiError("limit", 429);
      return englishBatch(10, 5);
    },
  });
  assert.equal(result.report.rateLimited, true);
  assert.equal(result.report.added, 1);
  assert.equal(result.state.posts[0].id, "first");
});
