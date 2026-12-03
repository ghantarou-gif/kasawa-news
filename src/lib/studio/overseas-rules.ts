/** Rules for Japanese posts whose replies are mostly English. */

export const POST_CAP = 200;
export const SKIP_CAP = 500;
const RECHECK_MS = 12 * 60 * 60 * 1000;
const KEEP_SKIP_MS = 7 * 24 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const KANA = /[\u3040-\u30ff]/g;
const OFFICIAL_MARK = /公式アカウント|公式サイト|ニュース配信|新聞社|通信社|放送局/;

const MEDIA_HANDLE_LIST = [
  "nhk",
  "nhk_news",
  "nhk_seikatsu",
  "nhk_pr",
  "asahi",
  "asahi_shimbun",
  "asahicom",
  "mainichi",
  "mainichijpnews",
  "yomiuri_online",
  "sankei_news",
  "nikkei",
  "nikkeibusiness",
  "kyodo_official",
  "47news",
  "jiji_press",
  "livedoornews",
  "yahoo_news_topics",
  "news24ntv",
  "tbsnewsdig",
  "fnn_news",
  "annnews",
  "huffpostjapan",
  "bbcnewsjapan",
  "reutersjapan",
  "cnn_co_jp",
  "toyokeizai",
  "diamond_online",
  "president_jp",
  "gendai_biz",
  "bunshun_online",
  "itmedia_news",
  "gigazine",
  "oricon",
  "natalie_mu",
  "modelpress",
  "kantei",
  "mofa_japan",
] as const;

const MEDIA_HANDLES = new Set<string>(MEDIA_HANDLE_LIST);

export class XApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "XApiError";
    this.status = status;
  }
}

export function isRateLimit(error: unknown): error is XApiError {
  return error instanceof XApiError && error.status === 429;
}

export type RawAuthor = {
  id: string;
  username: string;
  name: string;
  description: string;
  location: string;
  followers: number;
  verifiedType: string;
};

export type RawPost = {
  id: string;
  text: string;
  createdAt: string;
  author: RawAuthor;
  likes: number;
  reposts: number;
  replies: number;
  impressions: number | null;
  thumbnailUrl: string | null;
};

export type RawReply = {
  id: string;
  text: string;
  lang: string;
  authorId: string;
  username: string;
  name: string;
};

export type SampleReply = {
  id: string;
  handle: string;
  name: string;
  text: string;
};

export type OverseasPost = {
  id: string;
  url: string;
  handle: string;
  name: string;
  followers: number;
  likes: number;
  reposts: number;
  replies: number;
  impressions: number | null;
  likesPerFollower: number | null;
  text: string;
  thumbnailUrl: string | null;
  englishReplyRatio: number;
  replySampleSize: number;
  englishReplyCount: number;
  sampleReplies: SampleReply[];
  postedAt: string;
  collectedAt: string;
};

export type SkippedPost = {
  id: string;
  checkedAt: string;
  englishReplyRatio: number;
  replySampleSize: number;
};

export type OverseasState = {
  updatedAt: string | null;
  posts: OverseasPost[];
  skipped: SkippedPost[];
  /** Next archive search stops here and continues with older posts. */
  archiveUntil?: string | null;
};

export type BuzzConfig = {
  minLikes: number;
  maxAgeDays: number;
  minEnglishRatio: number;
  minReplies: number;
  minEnglishReplies: number;
  replySample: number;
  maxFollowers: number;
  maxCandidates: number;
  excludeHandles: string[];
};

export type PublicBuzzConfig = {
  minLikes: number;
  maxAgeDays: number;
  minEnglishRatio: number;
  minReplies: number;
  minEnglishReplies: number;
  replySample: number;
  maxFollowers: number;
  maxCandidates: number;
  hasToken: boolean;
};

export type ReplyScore = {
  ratio: number;
  sampled: number;
  english: number;
  samples: SampleReply[];
};

export type CollectReport = {
  added: number;
  checked: number;
  passedOver: number;
  remaining: number;
  rateLimited: boolean;
  warning: string | null;
  posts: OverseasPost[];
  updatedAt: string | null;
  config: PublicBuzzConfig;
};

const DEFAULTS = {
  minLikes: 5000,
  maxAgeDays: 3650,
  minEnglishRatio: 0.3,
  minReplies: 8,
  minEnglishReplies: 3,
  replySample: 40,
  maxFollowers: 500_000,
  maxCandidates: 8,
};

function intFrom(
  env: Record<string, string | undefined>,
  name: string,
  fallback: number,
  min: number,
  max: number,
): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.trunc(value)));
}

function ratioFrom(env: Record<string, string | undefined>, name: string, fallback: number): number {
  const raw = env[name]?.trim();
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return fallback;
  const ratio = value > 1 ? value / 100 : value;
  if (ratio > 1) return fallback;
  return ratio;
}

export function readBuzzConfig(env: Record<string, string | undefined> = process.env): BuzzConfig {
  return {
    minLikes: intFrom(env, "X_BUZZ_MIN_LIKES", DEFAULTS.minLikes, 1, 1_000_000),
    maxAgeDays: intFrom(env, "X_BUZZ_MAX_AGE_DAYS", DEFAULTS.maxAgeDays, 1, 3660),
    minEnglishRatio: ratioFrom(env, "X_BUZZ_MIN_EN_RATIO", DEFAULTS.minEnglishRatio),
    minReplies: intFrom(env, "X_BUZZ_MIN_REPLIES", DEFAULTS.minReplies, 1, 100),
    minEnglishReplies: intFrom(env, "X_BUZZ_MIN_ENGLISH", DEFAULTS.minEnglishReplies, 1, 5),
    replySample: intFrom(env, "X_BUZZ_REPLY_SAMPLE", DEFAULTS.replySample, 10, 100),
    maxFollowers: intFrom(env, "X_BUZZ_MAX_FOLLOWERS", DEFAULTS.maxFollowers, 0, 50_000_000),
    maxCandidates: intFrom(env, "X_BUZZ_MAX_CANDIDATES", DEFAULTS.maxCandidates, 1, 20),
    excludeHandles: (env.X_BUZZ_EXCLUDE_HANDLES ?? "")
      .split(",")
      .map((handle) => handle.trim().replace(/^@/, "").toLowerCase())
      .filter((handle) => handle.length > 0),
  };
}

export function bearerToken(env: Record<string, string | undefined> = process.env): string {
  return env.X_BEARER_TOKEN?.trim() ?? "";
}

export function publicBuzzConfig(env: Record<string, string | undefined> = process.env): PublicBuzzConfig {
  const config = readBuzzConfig(env);
  return {
    minLikes: config.minLikes,
    maxAgeDays: config.maxAgeDays,
    minEnglishRatio: config.minEnglishRatio,
    minReplies: config.minReplies,
    minEnglishReplies: config.minEnglishReplies,
    replySample: config.replySample,
    maxFollowers: config.maxFollowers,
    maxCandidates: config.maxCandidates,
    hasToken: bearerToken(env).length > 0,
  };
}

export function clampLimit(requested: number | undefined, maxCandidates: number): number {
  if (requested == null || !Number.isFinite(requested)) return maxCandidates;
  return Math.min(maxCandidates, Math.max(1, Math.trunc(requested)));
}

/** One member click checks at most this many reply threads, then the per-run cap. */
export const MEMBER_COLLECT_LIMIT = 3;

export function memberCollectLimit(requested: unknown, maxCandidates: number): number {
  const raw =
    typeof requested === "number" && Number.isFinite(requested)
      ? Math.trunc(requested)
      : MEMBER_COLLECT_LIMIT;
  return clampLimit(Math.min(raw, MEMBER_COLLECT_LIMIT), maxCandidates);
}

export function recentPostQuery(minLikes: number): string {
  return `lang:ja -is:retweet -is:reply min_faves:${Math.max(1, Math.trunc(minLikes))}`;
}

export function searchStartTime(now: Date, days: number): string {
  const start = new Date(now.getTime() - days * DAY_MS + 5 * 60 * 1000);
  return start.toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function kanaCount(text: string): number {
  return (text.match(KANA) ?? []).length;
}

export function likesPerFollower(likes: number, followers: number): number | null {
  if (!Number.isFinite(followers) || followers <= 0) return null;
  return Math.round((likes / followers) * 100) / 100;
}

export function safeThumbnail(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:") return null;
    if (parsed.hostname !== "pbs.twimg.com") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

export function withinDays(iso: string, days: number, now: Date): boolean {
  const time = Date.parse(iso);
  if (Number.isNaN(time)) return false;
  const age = now.getTime() - time;
  return age >= -5 * 60 * 1000 && age <= days * DAY_MS;
}

export function isExcludedAccount(author: RawAuthor, config: BuzzConfig): boolean {
  const handle = author.username.replace(/^@/, "").trim().toLowerCase();
  if (!handle) return true;
  if (MEDIA_HANDLES.has(handle)) return true;
  if (config.excludeHandles.includes(handle)) return true;
  const verified = author.verifiedType.trim().toLowerCase();
  if (verified === "business" || verified === "government") return true;
  if (config.maxFollowers > 0 && author.followers > config.maxFollowers) return true;
  const about = `${author.name}\n${author.description}`;
  if (OFFICIAL_MARK.test(about) && author.followers >= 20_000) return true;
  return false;
}

export function isCandidatePost(post: RawPost, config: BuzzConfig, now: Date): boolean {
  if (post.likes < config.minLikes) return false;
  if (kanaCount(post.text) < 4) return false;
  if (!withinDays(post.createdAt, config.maxAgeDays, now)) return false;
  if (isExcludedAccount(post.author, config)) return false;
  return true;
}

export type ReplyLanguage = "en" | "ja" | "other";

export function classifyReply(text: string, lang: string): ReplyLanguage {
  const code = lang.trim().toLowerCase();
  if (code === "en" || code.startsWith("en-")) return "en";
  if (code === "ja") return "ja";
  if (code && code !== "und" && code !== "qme" && code !== "zxx" && code !== "in") return "other";
  const stripped = text.replace(/https?:\/\/\S+/g, " ").replace(/[@#][\w_]+/g, " ");
  if (kanaCount(stripped) >= 2) return "ja";
  const latin = (stripped.match(/[A-Za-z]/g) ?? []).length;
  if (latin >= 8) return "en";
  return "other";
}

export function countableReplies(replies: RawReply[], authorId: string): RawReply[] {
  const seen = new Set<string>();
  const out: RawReply[] = [];
  for (const reply of replies) {
    if (!reply.id || seen.has(reply.id)) continue;
    if (reply.authorId && reply.authorId === authorId) continue;
    const stripped = reply.text.replace(/https?:\/\/\S+/g, "").trim();
    if (stripped.length < 2) continue;
    seen.add(reply.id);
    out.push(reply);
  }
  return out;
}

export function scoreReplies(replies: RawReply[]): ReplyScore {
  const englishReplies = replies.filter((reply) => classifyReply(reply.text, reply.lang) === "en");
  const sampled = replies.length;
  return {
    ratio: sampled === 0 ? 0 : englishReplies.length / sampled,
    sampled,
    english: englishReplies.length,
    samples: englishReplies.slice(0, 5).map((reply) => ({
      id: reply.id,
      handle: reply.username,
      name: reply.name,
      text: reply.text.slice(0, 400),
    })),
  };
}

export function pickCandidates(posts: RawPost[], limit: number): RawPost[] {
  const punch = (post: RawPost) => post.likes / Math.max(post.author.followers, 1);
  const byLikes = [...posts].sort((a, b) => b.likes - a.likes || a.id.localeCompare(b.id));
  const byPunch = [...posts].sort(
    (a, b) => punch(b) - punch(a) || b.likes - a.likes || a.id.localeCompare(b.id),
  );
  const picked: RawPost[] = [];
  const seen = new Set<string>();
  const punchSlots = Math.ceil(limit / 2);
  for (const post of [...byPunch.slice(0, punchSlots), ...byLikes]) {
    if (seen.has(post.id)) continue;
    seen.add(post.id);
    picked.push(post);
    if (picked.length >= limit) break;
  }
  return picked;
}

export function dedupeRaw(posts: RawPost[]): RawPost[] {
  const map = new Map<string, RawPost>();
  for (const post of posts) map.set(post.id, post);
  return [...map.values()];
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function postText(row: Record<string, unknown>): string {
  const note = asRecord(row.note_tweet);
  const long = asString(note?.text).trim();
  const short = asString(row.text).trim();
  return long || short;
}

function thumbnailFrom(
  row: Record<string, unknown>,
  media: Map<string, { type: string; url: string; preview: string }>,
): string | null {
  const attachments = asRecord(row.attachments);
  const keys = Array.isArray(attachments?.media_keys) ? attachments.media_keys : [];
  for (const key of keys) {
    if (typeof key !== "string") continue;
    const item = media.get(key);
    if (!item) continue;
    if (item.type === "photo" && item.url) return safeThumbnail(item.url);
    if (item.preview) return safeThumbnail(item.preview);
    if (item.url) return safeThumbnail(item.url);
  }
  return null;
}

export function normalizeSearchBody(body: unknown): RawPost[] {
  const root = asRecord(body);
  if (!root) return [];
  const includes = asRecord(root.includes);
  const users = new Map<string, RawAuthor>();
  for (const item of Array.isArray(includes?.users) ? includes.users : []) {
    const row = asRecord(item);
    if (!row) continue;
    const id = asString(row.id);
    const username = asString(row.username).replace(/^@/, "");
    if (!id || !username) continue;
    const metrics = asRecord(row.public_metrics);
    users.set(id, {
      id,
      username,
      name: asString(row.name),
      description: asString(row.description),
      location: asString(row.location),
      followers: asNumber(metrics?.followers_count) ?? 0,
      verifiedType: asString(row.verified_type),
    });
  }
  const media = new Map<string, { type: string; url: string; preview: string }>();
  for (const item of Array.isArray(includes?.media) ? includes.media : []) {
    const row = asRecord(item);
    if (!row) continue;
    const key = asString(row.media_key);
    if (!key) continue;
    media.set(key, {
      type: asString(row.type),
      url: asString(row.url),
      preview: asString(row.preview_image_url),
    });
  }
  const posts: RawPost[] = [];
  for (const item of Array.isArray(root.data) ? root.data : []) {
    const row = asRecord(item);
    if (!row) continue;
    const id = asString(row.id);
    const author = users.get(asString(row.author_id));
    const createdAt = asString(row.created_at);
    const text = postText(row);
    if (!id || !author || !createdAt || Number.isNaN(Date.parse(createdAt)) || !text) continue;
    const metrics = asRecord(row.public_metrics);
    posts.push({
      id,
      text: text.slice(0, 2000),
      createdAt,
      author,
      likes: asNumber(metrics?.like_count) ?? 0,
      reposts: asNumber(metrics?.retweet_count) ?? 0,
      replies: asNumber(metrics?.reply_count) ?? 0,
      impressions: asNumber(metrics?.impression_count),
      thumbnailUrl: thumbnailFrom(row, media),
    });
  }
  return posts;
}

export function normalizeReplies(body: unknown): RawReply[] {
  const root = asRecord(body);
  if (!root) return [];
  const includes = asRecord(root.includes);
  const users = new Map<string, { username: string; name: string }>();
  for (const item of Array.isArray(includes?.users) ? includes.users : []) {
    const row = asRecord(item);
    if (!row) continue;
    const id = asString(row.id);
    if (!id) continue;
    users.set(id, {
      username: asString(row.username).replace(/^@/, ""),
      name: asString(row.name),
    });
  }
  const replies: RawReply[] = [];
  for (const item of Array.isArray(root.data) ? root.data : []) {
    const row = asRecord(item);
    if (!row) continue;
    const id = asString(row.id);
    const text = asString(row.text).trim();
    if (!id || !text) continue;
    const authorId = asString(row.author_id);
    const user = users.get(authorId);
    replies.push({
      id,
      text: text.slice(0, 400),
      lang: asString(row.lang),
      authorId,
      username: user?.username ?? "",
      name: user?.name ?? "",
    });
  }
  return replies;
}

export function readNextToken(body: unknown): string {
  const meta = asRecord(asRecord(body)?.meta);
  return asString(meta?.next_token);
}

function emptyState(): OverseasState {
  return { updatedAt: null, posts: [], skipped: [], archiveUntil: null };
}

function oldestCreatedAt(posts: RawPost[]): string | null {
  let oldest: string | null = null;
  for (const post of posts) {
    if (!oldest || post.createdAt < oldest) oldest = post.createdAt;
  }
  return oldest;
}

function blocksRecheck(row: SkippedPost, now: Date): boolean {
  const at = Date.parse(row.checkedAt);
  if (Number.isNaN(at)) return false;
  return now.getTime() - at < RECHECK_MS;
}

function pruneSkipped(rows: SkippedPost[], now: Date): SkippedPost[] {
  return rows.filter((row) => {
    const at = Date.parse(row.checkedAt);
    return !Number.isNaN(at) && now.getTime() - at < KEEP_SKIP_MS;
  });
}

function refreshPost(post: OverseasPost, raw: RawPost): OverseasPost {
  return {
    ...post,
    handle: raw.author.username || post.handle,
    name: raw.author.name || post.name,
    followers: raw.author.followers,
    likes: raw.likes,
    reposts: raw.reposts,
    replies: raw.replies,
    impressions: raw.impressions ?? post.impressions,
    likesPerFollower: likesPerFollower(raw.likes, raw.author.followers),
    text: raw.text || post.text,
    thumbnailUrl: raw.thumbnailUrl ?? post.thumbnailUrl,
    url: `https://x.com/${raw.author.username}/status/${raw.id}`,
  };
}

function toPost(post: RawPost, score: ReplyScore, now: Date): OverseasPost {
  return {
    id: post.id,
    url: `https://x.com/${post.author.username}/status/${post.id}`,
    handle: post.author.username,
    name: post.author.name,
    followers: post.author.followers,
    likes: post.likes,
    reposts: post.reposts,
    replies: post.replies,
    impressions: post.impressions,
    likesPerFollower: likesPerFollower(post.likes, post.author.followers),
    text: post.text,
    thumbnailUrl: safeThumbnail(post.thumbnailUrl),
    englishReplyRatio: score.ratio,
    replySampleSize: score.sampled,
    englishReplyCount: score.english,
    sampleReplies: score.samples,
    postedAt: post.createdAt,
    collectedAt: now.toISOString(),
  };
}

function capPosts(posts: OverseasPost[]): OverseasPost[] {
  return [...posts].sort((a, b) => b.postedAt.localeCompare(a.postedAt)).slice(0, POST_CAP);
}

export function emptyOverseasState(): OverseasState {
  return emptyState();
}

export async function runCollect(input: {
  config: BuzzConfig;
  state: OverseasState;
  now: Date;
  limit: number;
  search: () => Promise<RawPost[]>;
  replies: (postId: string) => Promise<RawReply[]>;
}): Promise<{ state: OverseasState; report: Omit<CollectReport, "posts" | "updatedAt" | "config"> }> {
  const { config, now } = input;
  let warning: string | null = null;
  let rateLimited = false;
  let found: RawPost[] = [];
  try {
    found = await input.search();
  } catch (error) {
    if (isRateLimit(error)) {
      return {
        state: input.state,
        report: {
          added: 0,
          checked: 0,
          passedOver: 0,
          remaining: 0,
          rateLimited: true,
          warning: error.message,
        },
      };
    }
    throw error;
  }

  let state: OverseasState = {
    ...input.state,
    skipped: pruneSkipped(input.state.skipped, now),
  };
  const candidates = dedupeRaw(found).filter((post) => isCandidatePost(post, config, now));
  const rawById = new Map(candidates.map((post) => [post.id, post]));
  state = {
    ...state,
    posts: state.posts.map((post) => {
      const raw = rawById.get(post.id);
      return raw ? refreshPost(post, raw) : post;
    }),
  };

  const known = new Set(state.posts.map((post) => post.id));
  const blocked = new Set(state.skipped.filter((row) => blocksRecheck(row, now)).map((row) => row.id));
  const pending = candidates.filter((post) => !known.has(post.id) && !blocked.has(post.id));
  const batch = pickCandidates(pending, input.limit);
  let added = 0;
  let checked = 0;
  let passedOver = 0;

  for (const post of batch) {
    let replies: RawReply[] = [];
    try {
      replies = await input.replies(post.id);
    } catch (error) {
      if (isRateLimit(error)) {
        rateLimited = true;
        warning = error.message;
        break;
      }
      throw error;
    }
    checked += 1;
    const countable = countableReplies(replies, post.author.id);
    const score = scoreReplies(countable);
    const pass =
      countable.length >= config.minReplies &&
      score.english >= config.minEnglishReplies &&
      score.ratio + 1e-9 >= config.minEnglishRatio;
    if (!pass) {
      state = {
        ...state,
        skipped: [
          {
            id: post.id,
            checkedAt: now.toISOString(),
            englishReplyRatio: score.ratio,
            replySampleSize: countable.length,
          },
          ...state.skipped.filter((row) => row.id !== post.id),
        ].slice(0, SKIP_CAP),
      };
      passedOver += 1;
      continue;
    }
    const created = toPost(post, score, now);
    state = {
      ...state,
      posts: capPosts([created, ...state.posts.filter((item) => item.id !== created.id)]),
    };
    added += 1;
  }

  const postIds = new Set(state.posts.map((post) => post.id));
  const blockedAfter = new Set(
    state.skipped.filter((row) => blocksRecheck(row, now)).map((row) => row.id),
  );
  const remaining = candidates.filter((post) => !postIds.has(post.id) && !blockedAfter.has(post.id)).length;
  const floor = searchStartTime(now, config.maxAgeDays);
  let archiveUntil = input.state.archiveUntil ?? null;
  if (found.length === 0) {
    archiveUntil = null;
  } else if (remaining === 0 && !rateLimited) {
    const oldest = oldestCreatedAt(found);
    archiveUntil = oldest && oldest > floor ? oldest : null;
  }
  state = { ...state, updatedAt: now.toISOString(), archiveUntil };

  return {
    state,
    report: { added, checked, passedOver, remaining, rateLimited, warning },
  };
}
