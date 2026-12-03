import { buzzStyles } from "./buzz-prompt.ts";

export type MediaKind = "image" | "video" | "gif";

export type PackMedia = {
  type: MediaKind;
  url: string;
  thumbnail?: string;
};

export type PackAuthor = {
  screen_name: string;
  name: string;
};

export type PackPoll = {
  choices: { label: string; count: number | null }[];
  total: number | null;
};

export type PackItem = {
  id: string;
  url: string;
  author: PackAuthor;
  text: string;
  text_ja: string;
  lang: string;
  created_at: string;
  media: PackMedia[];
  poll: PackPoll | null;
};

export type PackFit = {
  pick: boolean;
  reason: string;
};

export type PackPost = PackItem & {
  metrics: {
    likes: number | null;
    reposts: number | null;
    replies: number | null;
    quotes: number | null;
    bookmarks: number | null;
    views: number | null;
  };
  quote: PackItem | null;
  replying_to: PackItem | null;
  replies: PackItem[];
  replies_note: string;
  source: "fxtwitter" | "syndication";
  fit: PackFit | null;
  community_note: string;
  error: string;
};

export type BuzzPack = {
  kind: "buzz-pack";
  version: 1;
  collected_at: string;
  fetched_at: string;
  source_url: string;
  page_type: string;
  query: string;
  user: string;
  tab: string;
  axis: string;
  posts: PackPost[];
  notes: string[];
};

export type RecorderFile = {
  collected_at: string;
  mode: string;
  source_url: string;
  page_type: string;
  query: string;
  user: string;
  tab: string;
  ids: { screen: string; id: string }[];
};

export type BuzzLocale = "ja" | "en";

const MAX_IDS = 400;
const STYLE_LINE = buzzStyles.map((style) => style.id).join("、");

const NOTES: Record<BuzzLocale, string[]> = {
  ja: [
    "本文・画像・動画・引用は fxtwitter から取っています。失敗したIDだけ syndication に切り替えています。",
    "リプの本文・画像・動画は、この2つの公開APIでは取れません。リプ数だけ metrics.replies に入っています。",
    "添付の画像と動画は確認用です。投稿に使う画像はPDかCCを探し、動画は元の映像を切り抜いて字幕を付けてください。",
  ],
  en: [
    "Text, images, video, and quotes come from fxtwitter. Syndication is used only when fxtwitter fails for that ID.",
    "Reply text and reply media are not returned by these two public APIs. Only the reply count is stored in metrics.replies.",
    "Attached images and video are for review. For a post, look for PD or CC images, and clip the original video with your own subtitles.",
  ],
};

const REPLIES_NOTE: Record<BuzzLocale, string> = {
  ja: "リプ本文はこのAPIからは取れません。",
  en: "Reply text is not available from this API.",
};

export function defaultAxis(locale: BuzzLocale): string {
  if (locale === "en") {
    return "Short news posts. Keep the facts, numbers, and names. Rewrite the wording. Skip posts that do not fit a news account.";
  }
  return "日本の時事・社会・海外ニュースを、短い日本語で刺す。数字、矛盾、構造を残す。丸写しはしない。";
}

export function tokyoStamp(date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const get = (type: Intl.DateTimeFormatPartTypes) => parts.find((part) => part.type === type)?.value ?? "00";
  return `${get("year")}-${get("month")}-${get("day")}_${get("hour")}${get("minute")}`;
}

function str(value: unknown): string {
  if (typeof value === "string") return value;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return "";
}

function numOrNull(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() && Number.isFinite(Number(value))) return Number(value);
  return null;
}

function asBool(value: unknown): boolean {
  return value === true || value === 1 || value === "true" || value === "yes";
}

function looksJapanese(text: string, lang: string): boolean {
  if (lang.toLowerCase().startsWith("ja")) return true;
  const kana = text.match(/[\u3040-\u30ff]/g)?.length ?? 0;
  return kana >= 4;
}

function fillTranslation(text: string, lang: string, given = ""): string {
  const ready = given.trim();
  if (ready) return ready;
  return looksJapanese(text, lang) ? text : "";
}

function statusUrl(screen: string, id: string): string {
  const name = screen.replace(/^@/, "").trim();
  if (name) return `https://x.com/${encodeURIComponent(name)}/status/${id}`;
  return `https://x.com/i/status/${id}`;
}

function emptyMetrics(): PackPost["metrics"] {
  return { likes: null, reposts: null, replies: null, quotes: null, bookmarks: null, views: null };
}

function mediaKind(value: unknown): MediaKind {
  const kind = str(value).toLowerCase();
  if (kind === "video") return "video";
  if (kind === "gif" || kind === "animated_gif") return "gif";
  return "image";
}

function pixels(url: string): number {
  const match = /(\d{2,5})x(\d{2,5})/.exec(url);
  return match ? Number(match[1]) * Number(match[2]) : 0;
}

type FxMedia = {
  type?: string;
  url?: string;
  thumbnail_url?: string;
  formats?: { url?: string; bitrate?: number; container?: string }[];
};

type FxTweet = {
  id?: string;
  url?: string;
  text?: string;
  lang?: string | null;
  created_at?: string;
  replies?: number;
  retweets?: number;
  likes?: number;
  bookmarks?: number;
  quotes?: number;
  views?: number | null;
  author?: { screen_name?: string; name?: string };
  media?: { all?: FxMedia[]; photos?: FxMedia[]; videos?: FxMedia[] };
  quote?: FxTweet | null;
  replying_to_status?: FxTweet | null;
  poll?: { choices?: { label?: string; count?: number }[]; total_votes?: number } | null;
  community_note?: { text?: string } | string | null;
  thread?: FxTweet[];
};

function videoFromFx(item: FxMedia): string {
  const mp4 = (item.formats ?? []).filter((format) => {
    const url = format.url ?? "";
    return Boolean(url) && (format.container === "mp4" || url.includes(".mp4"));
  });
  mp4.sort((a, b) => (b.bitrate ?? 0) - (a.bitrate ?? 0));
  return mp4[0]?.url || item.url || "";
}

function mediaFromFx(media: FxTweet["media"]): PackMedia[] {
  const all = [
    ...(media?.all ?? []),
    ...(media?.all?.length ? [] : media?.photos ?? []),
    ...(media?.all?.length ? [] : media?.videos ?? []),
  ];
  const out: PackMedia[] = [];
  for (const item of all) {
    const type = mediaKind(item.type);
    const url = type === "image" ? item.url || "" : videoFromFx(item);
    if (!url) continue;
    const row: PackMedia = { type, url };
    if (item.thumbnail_url) row.thumbnail = item.thumbnail_url;
    out.push(row);
  }
  return out;
}

function pollFromFx(poll: FxTweet["poll"]): PackPoll | null {
  const choices = (poll?.choices ?? [])
    .map((choice) => ({ label: str(choice.label).trim(), count: numOrNull(choice.count) }))
    .filter((choice) => choice.label);
  if (!choices.length) return null;
  return { choices, total: numOrNull(poll?.total_votes) };
}

function noteText(note: FxTweet["community_note"]): string {
  if (!note) return "";
  if (typeof note === "string") return note;
  return str(note.text);
}

function itemFromFx(tweet: FxTweet, depth = 0): PackItem {
  const id = str(tweet.id);
  const screen = str(tweet.author?.screen_name).replace(/^@/, "");
  const text = str(tweet.text);
  const lang = str(tweet.lang);
  return {
    id,
    url: str(tweet.url) || statusUrl(screen, id),
    author: { screen_name: screen, name: str(tweet.author?.name) || screen },
    text,
    text_ja: fillTranslation(text, lang),
    lang,
    created_at: str(tweet.created_at),
    media: mediaFromFx(tweet.media),
    poll: depth > 0 ? null : pollFromFx(tweet.poll),
  };
}

export function postFromFx(tweet: FxTweet, locale: BuzzLocale): PackPost {
  const item = itemFromFx(tweet);
  const replies = (tweet.thread ?? [])
    .filter((row) => str(row.id) && str(row.id) !== item.id)
    .map((row) => itemFromFx(row, 1));
  return {
    ...item,
    metrics: {
      likes: numOrNull(tweet.likes),
      reposts: numOrNull(tweet.retweets),
      replies: numOrNull(tweet.replies),
      quotes: numOrNull(tweet.quotes),
      bookmarks: numOrNull(tweet.bookmarks),
      views: numOrNull(tweet.views),
    },
    quote: tweet.quote && str(tweet.quote.id) ? itemFromFx(tweet.quote, 1) : null,
    replying_to:
      tweet.replying_to_status && str(tweet.replying_to_status.id)
        ? itemFromFx(tweet.replying_to_status, 1)
        : null,
    replies,
    replies_note: replies.length ? "" : REPLIES_NOTE[locale],
    source: "fxtwitter",
    fit: null,
    community_note: noteText(tweet.community_note),
    error: "",
  };
}

type SynMedia = { url?: string };
type SynVideo = { poster?: string; variants?: { type?: string; src?: string }[] };
type SynTweet = {
  id_str?: string;
  text?: string;
  lang?: string;
  created_at?: string;
  favorite_count?: number;
  retweet_count?: number;
  conversation_count?: number;
  reply_count?: number;
  user?: { screen_name?: string; name?: string };
  photos?: SynMedia[];
  video?: SynVideo | null;
  mediaDetails?: { type?: string; media_url_https?: string }[];
  quoted_tweet?: SynTweet | null;
  __typename?: string;
};

function bestMp4(variants: { type?: string; src?: string }[] | undefined): string {
  const mp4 = (variants ?? []).filter((variant) => (variant.type ?? "").includes("mp4") && variant.src);
  mp4.sort((a, b) => pixels(b.src ?? "") - pixels(a.src ?? ""));
  return mp4[0]?.src ?? "";
}

function mediaFromSyn(tweet: SynTweet): PackMedia[] {
  const out: PackMedia[] = [];
  for (const photo of tweet.photos ?? []) {
    if (photo.url) out.push({ type: "image", url: photo.url });
  }
  const videoUrl = bestMp4(tweet.video?.variants);
  if (videoUrl) {
    const row: PackMedia = { type: "video", url: videoUrl };
    if (tweet.video?.poster) row.thumbnail = tweet.video.poster;
    out.push(row);
  }
  if (!out.length) {
    for (const detail of tweet.mediaDetails ?? []) {
      const url = str(detail.media_url_https);
      if (!url) continue;
      const type = mediaKind(detail.type);
      out.push(type === "video" ? { type, url, thumbnail: url } : { type: type === "gif" ? "gif" : "image", url });
    }
  }
  return out;
}

function itemFromSyn(tweet: SynTweet): PackItem {
  const id = str(tweet.id_str);
  const screen = str(tweet.user?.screen_name).replace(/^@/, "");
  const text = str(tweet.text);
  const lang = str(tweet.lang);
  return {
    id,
    url: statusUrl(screen, id),
    author: { screen_name: screen, name: str(tweet.user?.name) || screen },
    text,
    text_ja: fillTranslation(text, lang),
    lang,
    created_at: str(tweet.created_at),
    media: mediaFromSyn(tweet),
    poll: null,
  };
}

export function postFromSyndication(tweet: SynTweet, locale: BuzzLocale): PackPost {
  const item = itemFromSyn(tweet);
  return {
    ...item,
    metrics: {
      likes: numOrNull(tweet.favorite_count),
      reposts: numOrNull(tweet.retweet_count),
      replies: numOrNull(tweet.conversation_count ?? tweet.reply_count),
      quotes: null,
      bookmarks: null,
      views: null,
    },
    quote: tweet.quoted_tweet?.id_str ? itemFromSyn(tweet.quoted_tweet) : null,
    replying_to: null,
    replies: [],
    replies_note: REPLIES_NOTE[locale],
    source: "syndication",
    fit: null,
    community_note: "",
    error: "",
  };
}

export function syndicationToken(id: string): string {
  return ((Number(id) / 1e15) * Math.PI).toString(36).replace(/(0+|\.)/g, "");
}

export function syndicationUrl(id: string): string {
  const params = new URLSearchParams({ id, token: syndicationToken(id) });
  return `https://cdn.syndication.twimg.com/tweet-result?${params.toString()}`;
}

function failedPost(screen: string, id: string, message: string, locale: BuzzLocale): PackPost {
  return {
    id,
    url: statusUrl(screen, id),
    author: { screen_name: screen, name: screen },
    text: "",
    text_ja: "",
    lang: "",
    created_at: "",
    media: [],
    poll: null,
    metrics: emptyMetrics(),
    quote: null,
    replying_to: null,
    replies: [],
    replies_note: REPLIES_NOTE[locale],
    source: "fxtwitter",
    fit: null,
    community_note: "",
    error: message,
  };
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  return JSON.parse(text) as unknown;
}

function requestHeaders(): HeadersInit {
  const headers: Record<string, string> = { accept: "application/json" };
  if (typeof window === "undefined") headers["user-agent"] = "kasawa-news-buzz-pack";
  return headers;
}

async function fetchOne(
  row: { screen: string; id: string },
  locale: BuzzLocale,
  fetchImpl: typeof fetch,
  signal?: AbortSignal,
): Promise<PackPost> {
  const fxUrl = `https://api.fxtwitter.com/status/${encodeURIComponent(row.id)}`;
  try {
    const response = await fetchImpl(fxUrl, { headers: requestHeaders(), signal });
    if (response.ok) {
      const body = (await readJson(response)) as { code?: number; tweet?: FxTweet } | null;
      if (body?.tweet && (body.code === undefined || body.code === 200)) {
        const post = postFromFx(body.tweet, locale);
        if (!post.author.screen_name && row.screen) {
          post.author.screen_name = row.screen;
          post.author.name = post.author.name || row.screen;
          post.url = statusUrl(row.screen, post.id || row.id);
        }
        post.id = post.id || row.id;
        return post;
      }
    }
  } catch (error) {
    if (signal?.aborted) throw error;
  }

  try {
    const response = await fetchImpl(syndicationUrl(row.id), { headers: requestHeaders(), signal });
    if (!response.ok) return failedPost(row.screen, row.id, `HTTP ${response.status}`, locale);
    const body = (await readJson(response)) as SynTweet | null;
    if (!body || body.__typename === "TweetTombstone" || !body.id_str) {
      return failedPost(row.screen, row.id, "syndication empty", locale);
    }
    const post = postFromSyndication(body, locale);
    if (!post.author.screen_name && row.screen) post.author.screen_name = row.screen;
    return post;
  } catch (error) {
    if (signal?.aborted) throw error;
    const message = error instanceof Error ? error.message : "fetch failed";
    return failedPost(row.screen, row.id, message, locale);
  }
}

async function mapPool<T, R>(
  items: T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const out = new Array<R>(items.length);
  let cursor = 0;
  const workers = Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (cursor < items.length) {
      const index = cursor;
      cursor += 1;
      out[index] = await fn(items[index], index);
    }
  });
  await Promise.all(workers);
  return out;
}

export type FetchPackOptions = {
  axis?: string;
  locale?: BuzzLocale;
  signal?: AbortSignal;
  concurrency?: number;
  onProgress?: (done: number, total: number) => void;
  fetchImpl?: typeof fetch;
};

export async function fetchPack(file: RecorderFile, options: FetchPackOptions = {}): Promise<BuzzPack> {
  const locale = options.locale ?? "ja";
  const fetchImpl = options.fetchImpl ?? fetch;
  const ids = file.ids.slice(0, MAX_IDS);
  let done = 0;
  const posts = await mapPool(ids, options.concurrency ?? 3, async (row) => {
    if (options.signal?.aborted) {
      throw new DOMException("Aborted", "AbortError");
    }
    const post = await fetchOne(row, locale, fetchImpl, options.signal);
    done += 1;
    options.onProgress?.(done, ids.length);
    return post;
  });
  const notes = [...NOTES[locale]];
  if (file.ids.length > ids.length) {
    notes.push(
      locale === "ja"
        ? `IDが${file.ids.length}件あったので、先頭${MAX_IDS}件だけ取得しました。`
        : `The file had ${file.ids.length} IDs. Only the first ${MAX_IDS} were fetched.`,
    );
  }
  return {
    kind: "buzz-pack",
    version: 1,
    collected_at: file.collected_at,
    fetched_at: new Date().toISOString(),
    source_url: file.source_url,
    page_type: file.page_type,
    query: file.query,
    user: file.user,
    tab: file.tab,
    axis: (options.axis ?? "").trim() || defaultAxis(locale),
    posts,
    notes,
  };
}

function parseIdRow(row: unknown): { screen: string; id: string } | null {
  if (Array.isArray(row) && row.length >= 2) {
    const id = str(row[1]).trim();
    if (!/^\d{1,22}$/.test(id)) return null;
    return { screen: str(row[0]).replace(/^@/, "").trim(), id };
  }
  if (typeof row === "string" && /^\d{1,22}$/.test(row.trim())) return { screen: "", id: row.trim() };
  if (row && typeof row === "object") {
    const record = row as { id?: unknown; screen?: unknown; screen_name?: unknown };
    const id = str(record.id).trim();
    if (!/^\d{1,22}$/.test(id)) return null;
    return { screen: str(record.screen_name || record.screen).replace(/^@/, "").trim(), id };
  }
  return null;
}

export function parseRecorder(value: unknown): RecorderFile | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (!Array.isArray(record.ids)) return null;
  const ids: RecorderFile["ids"] = [];
  const seen = new Set<string>();
  for (const row of record.ids) {
    const parsed = parseIdRow(row);
    if (!parsed || seen.has(parsed.id)) continue;
    seen.add(parsed.id);
    ids.push(parsed);
  }
  if (!ids.length) return null;
  return {
    collected_at: str(record.collected_at),
    mode: str(record.mode),
    source_url: str(record.source_url),
    page_type: str(record.page_type),
    query: str(record.query),
    user: str(record.user),
    tab: str(record.tab),
    ids,
  };
}

function mediaFromUnknown(value: unknown): PackMedia[] {
  if (!Array.isArray(value)) return [];
  const out: PackMedia[] = [];
  for (const row of value) {
    if (!row || typeof row !== "object") continue;
    const record = row as { type?: unknown; url?: unknown; thumbnail?: unknown };
    const url = str(record.url).trim();
    if (!url) continue;
    const item: PackMedia = { type: mediaKind(record.type), url };
    const thumbnail = str(record.thumbnail).trim();
    if (thumbnail) item.thumbnail = thumbnail;
    out.push(item);
  }
  return out;
}

function itemFromUnknown(value: unknown): PackItem | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  const id = str(record.id).trim();
  const text = str(record.text);
  if (!id && !text) return null;
  const authorRaw = (record.author ?? {}) as { screen_name?: unknown; name?: unknown };
  const screen = str(authorRaw.screen_name).replace(/^@/, "");
  const lang = str(record.lang);
  return {
    id,
    url: str(record.url) || (id ? statusUrl(screen, id) : ""),
    author: { screen_name: screen, name: str(authorRaw.name) || screen },
    text,
    text_ja: fillTranslation(text, lang, str(record.text_ja)),
    lang,
    created_at: str(record.created_at),
    media: mediaFromUnknown(record.media),
    poll: null,
  };
}

function fitFromUnknown(value: unknown): PackFit | null {
  if (!value || typeof value !== "object") return null;
  const record = value as { pick?: unknown; reason?: unknown };
  if (record.pick === undefined && record.reason === undefined) return null;
  return { pick: asBool(record.pick), reason: str(record.reason) };
}

function postFromUnknown(value: unknown, locale: BuzzLocale): PackPost | null {
  const item = itemFromUnknown(value);
  if (!item) return null;
  const record = value as Record<string, unknown>;
  const metricsRaw = (record.metrics ?? {}) as Record<string, unknown>;
  const replies = Array.isArray(record.replies)
    ? record.replies.map((row) => itemFromUnknown(row)).filter((row): row is PackItem => Boolean(row))
    : [];
  return {
    ...item,
    metrics: {
      likes: numOrNull(metricsRaw.likes),
      reposts: numOrNull(metricsRaw.reposts),
      replies: numOrNull(metricsRaw.replies),
      quotes: numOrNull(metricsRaw.quotes),
      bookmarks: numOrNull(metricsRaw.bookmarks),
      views: numOrNull(metricsRaw.views),
    },
    quote: itemFromUnknown(record.quote),
    replying_to: itemFromUnknown(record.replying_to),
    replies,
    replies_note: str(record.replies_note) || (replies.length ? "" : REPLIES_NOTE[locale]),
    source: record.source === "syndication" ? "syndication" : "fxtwitter",
    fit: fitFromUnknown(record.fit),
    community_note: str(record.community_note),
    error: str(record.error),
  };
}

export function packFromUnknown(value: unknown, locale: BuzzLocale = "ja"): BuzzPack | null {
  if (!value || typeof value !== "object") return null;
  const record = value as Record<string, unknown>;
  if (record.kind !== "buzz-pack" || !Array.isArray(record.posts)) return null;
  const posts = record.posts
    .map((row) => postFromUnknown(row, locale))
    .filter((row): row is PackPost => Boolean(row));
  if (!posts.length) return null;
  const notes = Array.isArray(record.notes) ? record.notes.map((row) => str(row)).filter(Boolean) : NOTES[locale];
  return {
    kind: "buzz-pack",
    version: 1,
    collected_at: str(record.collected_at),
    fetched_at: str(record.fetched_at) || new Date().toISOString(),
    source_url: str(record.source_url),
    page_type: str(record.page_type),
    query: str(record.query),
    user: str(record.user),
    tab: str(record.tab),
    axis: str(record.axis) || defaultAxis(locale),
    posts,
    notes,
  };
}

export function readBuzzInput(
  raw: string,
  locale: BuzzLocale = "ja",
): { kind: "recorder"; file: RecorderFile } | { kind: "pack"; pack: BuzzPack } | null {
  const trimmed = raw.trim();
  const start = trimmed.indexOf("{");
  const end = trimmed.lastIndexOf("}");
  if (start < 0 || end <= start) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed.slice(start, end + 1));
  } catch {
    return null;
  }
  const pack = packFromUnknown(parsed, locale);
  if (pack) return { kind: "pack", pack };
  const file = parseRecorder(parsed);
  if (file) return { kind: "recorder", file };
  return null;
}

function sameItem(base: PackItem, incoming: PackItem | null): PackItem {
  if (!incoming) return base;
  return { ...base, text_ja: incoming.text_ja.trim() ? incoming.text_ja : base.text_ja };
}

export function mergePack(base: BuzzPack, incoming: BuzzPack): BuzzPack {
  const byId = new Map(incoming.posts.map((post) => [post.id, post]));
  return {
    ...base,
    axis: incoming.axis.trim() || base.axis,
    posts: base.posts.map((post) => {
      const next = byId.get(post.id);
      if (!next) return post;
      return {
        ...post,
        text_ja: next.text_ja.trim() ? next.text_ja : post.text_ja,
        quote: post.quote ? sameItem(post.quote, next.quote) : next.quote,
        replying_to: post.replying_to ? sameItem(post.replying_to, next.replying_to) : next.replying_to,
        replies: next.replies.length ? next.replies : post.replies,
        replies_note: next.replies.length ? next.replies_note : post.replies_note,
        fit: next.fit ?? post.fit,
        community_note: next.community_note || post.community_note,
      };
    }),
  };
}

function esc(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function mediaHtml(media: PackMedia[], locale: BuzzLocale): string {
  if (!media.length) return "";
  const caution = locale === "ja" ? "確認用。投稿にはそのまま使わない" : "For review. Do not republish as-is";
  const blocks = media
    .map((item) => {
      if (item.type === "image") {
        return `<figure><img src="${esc(item.url)}" alt="" loading="lazy"><figcaption>${esc(caution)}</figcaption></figure>`;
      }
      const poster = item.thumbnail ? ` poster="${esc(item.thumbnail)}"` : "";
      return `<figure><video controls preload="none"${poster} src="${esc(item.url)}"></video><figcaption>${esc(caution)}</figcaption></figure>`;
    })
    .join("");
  return `<div class="media">${blocks}</div>`;
}

function itemHtml(item: PackItem, locale: BuzzLocale): string {
  const who = item.author.name || item.author.screen_name || "post";
  const handle = item.author.screen_name ? `@${item.author.screen_name}` : "";
  const translated = item.text_ja && item.text_ja !== item.text;
  const pending = locale === "ja" ? "日本語訳はまだ" : "Translation not filled in yet";
  return `<article class="quote">
    <header><strong>${esc(who)}</strong> <span>${esc(handle)}</span></header>
    <p class="text">${esc(item.text)}</p>
    ${translated ? `<p class="ja">${esc(item.text_ja)}</p>` : item.text_ja ? "" : `<p class="pending">${esc(pending)}</p>`}
    ${mediaHtml(item.media, locale)}
    ${item.url ? `<a href="${esc(item.url)}">${esc(item.url)}</a>` : ""}
  </article>`;
}

function metric(label: string, value: number | null): string {
  if (value === null) return "";
  return `<span>${esc(label)} ${value.toLocaleString("en-US")}</span>`;
}

export function renderBuzzHtml(pack: BuzzPack, locale: BuzzLocale = "ja"): string {
  const title = locale === "ja" ? "バズパク確認" : "Buzz pack review";
  const picked = pack.posts.filter((post) => post.fit?.pick);
  const cards = pack.posts
    .map((post) => {
      const anchor = post.id ? ` id="p${esc(post.id)}"` : "";
      const who = post.author.name || post.author.screen_name || post.id;
      const handle = post.author.screen_name ? `@${post.author.screen_name}` : "";
      const translated = post.text_ja && post.text_ja !== post.text;
      const pending = locale === "ja" ? "日本語訳はまだ" : "Translation not filled in yet";
      const reason = post.fit?.reason ? `<p class="reason">${esc(post.fit.reason)}</p>` : "";
      const badge = post.fit?.pick
        ? `<em class="pick">${locale === "ja" ? "合いそう" : "Fit"}</em>`
        : post.fit
          ? `<em class="skip">${locale === "ja" ? "見送り" : "Skip"}</em>`
          : "";
      const poll = post.poll
        ? `<ul class="poll">${post.poll.choices
            .map((choice) => `<li>${esc(choice.label)}${choice.count !== null ? ` (${choice.count})` : ""}</li>`)
            .join("")}</ul>`
        : "";
      const error = post.error ? `<p class="error">${esc(post.error)}</p>` : "";
      const quoteLabel = locale === "ja" ? "引用" : "Quote";
      const parentLabel = locale === "ja" ? "返信先" : "Replying to";
      const replyLabel = locale === "ja" ? "リプ" : "Reply";
      return `<section${anchor} class="${post.fit?.pick ? "card pick-card" : "card"}">
        <header><strong>${esc(who)}</strong> <span>${esc(handle)}</span> ${badge}</header>
        <p class="meta">${esc(post.created_at)} · ${esc(post.source)}${post.lang ? ` · ${esc(post.lang)}` : ""}</p>
        ${error || `<p class="text">${esc(post.text)}</p>`}
        ${translated ? `<p class="ja">${esc(post.text_ja)}</p>` : post.text && !post.text_ja ? `<p class="pending">${pending}</p>` : ""}
        ${reason}
        ${poll}
        ${mediaHtml(post.media, locale)}
        ${post.community_note ? `<p class="note">${esc(post.community_note)}</p>` : ""}
        <p class="metrics">${[
          metric(locale === "ja" ? "返信" : "Replies", post.metrics.replies),
          metric(locale === "ja" ? "リポスト" : "Reposts", post.metrics.reposts),
          metric(locale === "ja" ? "いいね" : "Likes", post.metrics.likes),
          metric(locale === "ja" ? "表示" : "Views", post.metrics.views),
        ].join("")}</p>
        ${post.replies_note ? `<p class="pending">${esc(post.replies_note)}</p>` : ""}
        ${post.replies.map((reply) => `<h4>${replyLabel}</h4>${itemHtml(reply, locale)}`).join("")}
        ${post.quote ? `<h4>${quoteLabel}</h4>${itemHtml(post.quote, locale)}` : ""}
        ${post.replying_to ? `<h4>${parentLabel}</h4>${itemHtml(post.replying_to, locale)}` : ""}
        <a href="${esc(post.url)}">${esc(post.url)}</a>
      </section>`;
    })
    .join("\n");
  const noteBlock = pack.notes.map((note) => `<li>${esc(note)}</li>`).join("");
  const pickedBlock = picked.length
    ? `<h2>${locale === "ja" ? "合いそうなポスト" : "Posts that fit"} (${picked.length})</h2><ol>${picked
        .map(
          (post) =>
            `<li><a href="#p${esc(post.id)}">${esc(post.author.screen_name || post.id)}</a> ${esc((post.text_ja || post.text).slice(0, 80))}</li>`,
        )
        .join("")}</ol>`
    : "";
  return `<!DOCTYPE html>
<html lang="${locale}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>
  body { margin: 0; background: #000; color: #e7e9ea; font: 16px/1.55 -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; }
  main { max-width: 680px; margin: 0 auto; padding: 24px 16px 80px; }
  h1 { font-size: 22px; margin: 0 0 8px; }
  h2 { font-size: 16px; margin: 28px 0 8px; }
  h4 { margin: 14px 0 6px; color: #71767b; font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; }
  a { color: #1d9bf0; word-break: break-all; }
  ol, ul { padding-left: 1.2em; }
  .notes { color: #71767b; font-size: 13px; }
  .card, .quote { background: #16181c; border: 1px solid #2f3336; border-radius: 16px; padding: 14px 16px; margin: 12px 0; }
  .pick-card { border-color: #ffd400; }
  .quote { margin: 8px 0; }
  header strong { font-size: 15px; }
  header span, .meta, .metrics, figcaption, .pending { color: #71767b; font-size: 13px; }
  .text, .ja { white-space: pre-wrap; margin: 8px 0; }
  .ja { color: #ffe08a; }
  .reason { color: #ffd400; margin: 8px 0; }
  .error { color: #f4212e; }
  .pick, .skip { font-style: normal; font-size: 12px; border-radius: 999px; padding: 2px 8px; margin-left: 6px; }
  .pick { background: #ffd400; color: #000; }
  .skip { background: #2f3336; color: #e7e9ea; }
  .metrics { display: flex; flex-wrap: wrap; gap: 10px; }
  .media { display: grid; gap: 8px; }
  img, video { width: 100%; max-height: 420px; object-fit: contain; background: #000; border-radius: 12px; }
  figure { margin: 0; }
</style>
</head>
<body>
<main>
  <h1>${esc(title)}</h1>
  <p class="meta">${esc(pack.source_url)} · ${esc(pack.page_type)} · ${pack.posts.length}</p>
  <p>${esc(pack.axis)}</p>
  <ul class="notes">${noteBlock}</ul>
  ${pickedBlock}
  ${cards}
</main>
</body>
</html>`;
}

function compactPost(post: PackPost) {
  return {
    id: post.id,
    url: post.url,
    author: post.author.screen_name,
    text: post.text_ja || post.text,
    untranslated: !post.text_ja,
    quote: post.quote ? post.quote.text_ja || post.quote.text : "",
    metrics: post.metrics,
    media: post.media.map((item) => item.type),
    fit: post.fit,
  };
}

export function buildTranslatePrompt(pack: BuzzPack, locale: BuzzLocale = "ja"): string {
  const target = locale === "ja" ? "日本語" : "English";
  if (locale === "en") {
    return `Read the attached buzz-pack.json. Do not write posts yet.

Fill text_ja on every post, quote, and replying_to with a ${target} translation. If the text is already in ${target}, copy it into text_ja.
Set fit.pick to true only when the post fits this axis, and put a one-line reason in fit.reason. Otherwise pick is false.
Keep every media URL. Do not tell me to republish those images or videos.
Reply with the same JSON only. kind stays "buzz-pack".

Axis:
${pack.axis}

Images used later should be public domain or Creative Commons. Video should be found at its source, clipped, and subtitled. Reply bodies are already empty because the API did not return them. Leave replies empty.

File: buzz-pack.json`;
  }
  return `添付の buzz-pack.json を読む。投稿文はまだ書かない。

各ポスト、引用（quote）、返信先（replying_to）の text を${target}にして text_ja に入れる。すでに${target}なら text を text_ja に写す。
軸に合うものだけ fit.pick を true にし、fit.reason に理由を一行で書く。合わないものは pick を false にする。
media のURLは消さない。その画像や動画をそのまま投稿に使え、とは書かない。
返却は同じ形のJSONだけ。kind は "buzz-pack" のまま。説明は付けない。

軸:
${pack.axis}

このあと使う画像はPD（パブリックドメイン）かCC（クリエイティブ・コモンズ）を探す。動画は元の映像を探し、必要な部分を切り、字幕は自分で付ける。リプ本文はAPIが返さないので replies は空のままでよい。

ファイル: buzz-pack.json`;
}

export function buildDraftPrompt(pack: BuzzPack, locale: BuzzLocale = "ja"): string {
  const picked = pack.posts.filter((post) => post.fit?.pick);
  const source = (picked.length ? picked : pack.posts.filter((post) => !post.error))
    .slice()
    .sort((a, b) => (b.metrics.likes ?? 0) - (a.metrics.likes ?? 0))
    .slice(0, 30)
    .map(compactPost);
  const scope = picked.length
    ? locale === "ja"
      ? "fit.pick が true のネタだけを渡している。"
      : "Only posts marked fit.pick are included."
    : locale === "ja"
      ? "選別前なので、取得できたものを渡している。軸に合うものだけで書け。"
      : "Nothing is marked yet, so fetched posts are included. Write only from the ones that fit the axis.";
  if (locale === "en") {
    return `Write original X posts from these notes. Do not copy the source wording. Keep facts, numbers, and names.

${scope}

Return JSON only:
{"posts":[{"id":1,"text":"...","style":"...","tag":"breaking"}]}
tag is one of breaking, analysis, opinion, hook.
Styles to draw from: ${STYLE_LINE}
About 140 characters, 280 at most. One idea each. Natural spoken language.
Do not put the source media URLs in the post. Do not attack a private person. Criticize the structure, and keep the facts.

Axis:
${pack.axis}

Notes:
${JSON.stringify(source, null, 2)}`;
  }
  return `このネタから、Xの投稿を新しく書く。元ポストの言い回しはコピーしない。事実・数字・固有名詞は残す。

${scope}

返却はJSONだけ:
{"posts":[{"id":1,"text":"...","style":"...","tag":"breaking"}]}
tag は breaking / analysis / opinion / hook のいずれか。
使うスタイル: ${STYLE_LINE}
1本140字前後、最大280字。自然な日本語の話し言葉。
元の画像・動画のURLは本文に入れない。特定の個人を攻撃しない。構造と事実で書く。

軸:
${pack.axis}

ネタ:
${JSON.stringify(source, null, 2)}`;
}

export function packJsonName(date = new Date()): string {
  return `buzz-pack_${tokyoStamp(date)}.json`;
}

export function packHtmlName(date = new Date()): string {
  return `buzz-pack_${tokyoStamp(date)}.html`;
}
