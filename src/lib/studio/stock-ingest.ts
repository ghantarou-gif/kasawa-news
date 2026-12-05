import type { StockPost, StockRegion } from "./types";

export const STOCK_INGEST_LIMIT = 30;
const HOOK_LIMIT = 3;
const TEXT_LIMIT = 4000;
const GLOSS_LIMIT = 2000;
const HOOK_TEXT_LIMIT = 500;
const CREDIT_LIMIT = 120;
const DURATION_LIMIT = 600;

export type IngestError = { index: number; message: string };
export type IngestSkip = { index: number; sourceId: string };

export type IngestOutcome = {
  added: StockPost[];
  skipped: IngestSkip[];
  errors: IngestError[];
  /** Full list to persist. Unchanged when nothing was added. */
  posts: StockPost[];
};

const REGIONS = new Set<StockRegion>(["海外", "日本"]);

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

/** `{ items: [...] }`, or one object that already has `shelf` and `text`. */
export function itemsFromBody(body: unknown): unknown[] | null {
  const record = asRecord(body);
  if (!record) return null;
  if (Array.isArray(record.items)) return record.items;
  if (typeof record.shelf === "string" && typeof record.text === "string") return [body];
  return null;
}

function httpUrl(value: unknown): URL | null {
  if (typeof value !== "string" || !value.trim()) return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== "http:" && url.protocol !== "https:") return null;
  if (url.username || url.password) return null;
  return url;
}

function isXHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  return host === "x.com" || host === "twitter.com" || host.endsWith(".x.com") || host.endsWith(".twitter.com");
}

function statusIdFromUrl(value: unknown): string | null {
  const url = httpUrl(value);
  if (!url || !isXHost(url.hostname)) return null;
  const match = url.pathname.match(/\/status\/(\d{6,22})(?:\/|$)/);
  return match?.[1] ?? null;
}

function normalizedSourceUrl(value: string): string | null {
  const url = httpUrl(value);
  if (!url) return null;
  url.hash = "";
  url.search = "";
  const host = url.hostname.toLowerCase().replace(/^www\./, "");
  const path = url.pathname.replace(/\/+$/, "") || "/";
  return `${url.protocol}//${host}${path}`;
}

/** Status id when the URL is an X post. Otherwise `url:` plus the normalized URL. */
export function sourceDedupeId(
  sourceId: string | null | undefined,
  sourceUrl: string | null | undefined,
): { id: string } | { error: string } | null {
  const fromUrl = sourceUrl ? statusIdFromUrl(sourceUrl) : null;
  const raw = typeof sourceId === "string" ? sourceId.trim() : "";
  const fromField = /^\d{6,22}$/.test(raw) ? raw : "";
  if (raw && !fromField && !raw.startsWith("url:")) return { error: "sourceId は投稿IDの数字です。" };
  if (fromUrl && fromField && fromUrl !== fromField) {
    return { error: "sourceId と URL の投稿IDが違います。" };
  }
  if (fromUrl) return { id: fromUrl };
  if (fromField) return { id: fromField };
  if (sourceUrl) {
    const normalized = normalizedSourceUrl(sourceUrl);
    if (!normalized) return { error: "元投稿の URL が不正です。" };
    return { id: `url:${normalized}` };
  }
  return null;
}

function cleanHandle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const handle = value.trim().replace(/^@+/, "");
  if (!/^[A-Za-z0-9_]{1,15}$/.test(handle)) return null;
  return handle;
}

function requiredText(value: unknown, label: string, limit: number): { text: string } | { error: string } {
  if (typeof value !== "string" || !value.trim()) return { error: `${label}が空です。` };
  const text = value.trim();
  if (text.length > limit) return { error: `${label}が長すぎます。` };
  return { text };
}

function optionalUrl(value: unknown, label: string): { url: string | null } | { error: string } {
  if (value == null || value === "") return { url: null };
  const url = httpUrl(value);
  if (!url) return { error: `${label} は http または https の URL です。` };
  return { url: url.toString() };
}

function parseHooks(value: unknown): { hooks: string[] } | { error: string } {
  if (value == null) return { hooks: [] };
  if (!Array.isArray(value)) return { error: "hooks は文字列の配列です。" };
  const hooks: string[] = [];
  for (const item of value) {
    if (typeof item !== "string") return { error: "hooks は文字列の配列です。" };
    const text = item.trim();
    if (!text) continue;
    if (text.length > HOOK_TEXT_LIMIT) return { error: "書き出しが長すぎます。" };
    hooks.push(text);
    if (hooks.length === HOOK_LIMIT) break;
  }
  return { hooks };
}

function parseCreatedAt(value: unknown, now: Date): { iso: string } | { error: string } {
  if (value == null || value === "") return { iso: now.toISOString() };
  if (typeof value !== "string") return { error: "createdAt は ISO 8601 の文字列です。" };
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return { error: "createdAt を日付として読めません。" };
  if (date.getTime() - now.getTime() > 24 * 60 * 60 * 1000) return { error: "createdAt が未来すぎます。" };
  return { iso: date.toISOString() };
}

function parseDuration(value: unknown): { seconds: number | null } | { error: string } {
  if (value == null || value === "") return { seconds: null };
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0 || value > DURATION_LIMIT) {
    return { error: "durationSec は 1 から 600 の秒です。" };
  }
  const seconds = Math.round(value);
  if (seconds <= 0) return { error: "durationSec は 1 から 600 の秒です。" };
  return { seconds };
}

function parseItem(
  value: unknown,
  now: Date,
): { post: StockPost } | { error: string } {
  const row = asRecord(value);
  if (!row) return { error: "項目がオブジェクトではありません。" };
  const shelf = row.shelf;
  if (shelf !== "bookmark" && shelf !== "video") return { error: "shelf は bookmark か video です。" };

  const text = requiredText(row.text, "本文", TEXT_LIMIT);
  if ("error" in text) return text;
  const gloss = requiredText(row.gloss, "日本語", GLOSS_LIMIT);
  if ("error" in gloss) return gloss;

  if (typeof row.sourceUrl !== "string" || !row.sourceUrl.trim()) return { error: "元投稿の URL がありません。" };
  const source = httpUrl(row.sourceUrl);
  if (!source) return { error: "元投稿の URL が不正です。" };
  const sourceUrl = source.toString();
  const dedupe = sourceDedupeId(typeof row.sourceId === "string" ? row.sourceId : null, sourceUrl);
  if (!dedupe) return { error: "元投稿の URL がありません。" };
  if ("error" in dedupe) return dedupe;

  const handle = cleanHandle(row.sourceHandle);
  if (!handle) return { error: "sourceHandle は X のハンドルです。" };

  const created = parseCreatedAt(row.createdAt, now);
  if ("error" in created) return created;
  const duration = parseDuration(row.durationSec);
  if ("error" in duration) return duration;

  const video = optionalUrl(row.videoUrl, "videoUrl");
  if ("error" in video) return video;
  const poster = optionalUrl(row.videoPoster, "videoPoster");
  if ("error" in poster) return poster;
  const image = shelf === "bookmark" ? optionalUrl(row.imageUrl, "imageUrl") : { url: null as string | null };
  if ("error" in image) return image;

  let credit: string | null = null;
  if (typeof row.credit === "string" && row.credit.trim()) {
    credit = row.credit.trim();
    if (credit.length > CREDIT_LIMIT) return { error: "credit が長すぎます。" };
  }

  const post: StockPost = {
    id: crypto.randomUUID(),
    text: text.text,
    gloss: gloss.text,
    templateId: "",
    templateName: "",
    createdAt: created.iso,
    copiedAt: null,
    lane: shelf,
    shelf,
    sourceUrl,
    sourceHandle: handle,
    sourceId: dedupe.id,
    videoUrl: video.url,
    videoPoster: poster.url,
    durationSec: duration.seconds,
    credit,
  };

  if (shelf === "bookmark") {
    const hooks = parseHooks(row.hooks);
    if ("error" in hooks) return hooks;
    if (hooks.hooks.length > 0) post.hooks = hooks.hooks;
    post.imageUrl = image.url;
  }

  if (shelf === "video") {
    if (!video.url) return { error: "video には videoUrl が必要です。" };
    if (typeof row.likes !== "number" || !Number.isInteger(row.likes) || row.likes < 0) {
      return { error: "likes は 0 以上の整数です。" };
    }
    if (typeof row.likesPerHour !== "number" || !Number.isFinite(row.likesPerHour) || row.likesPerHour < 0) {
      return { error: "likesPerHour は 0 以上の数です。" };
    }
    const region = typeof row.region === "string" ? row.region.trim() : "";
    if (!REGIONS.has(region as StockRegion)) return { error: "region は 海外 か 日本 です。" };
    post.likes = row.likes;
    post.likesPerHour = row.likesPerHour;
    post.region = region as StockRegion;
  }

  return { post };
}

function seenKey(post: Pick<StockPost, "lane" | "sourceId" | "sourceUrl">): string | null {
  if (post.lane !== "bookmark" && post.lane !== "video") return null;
  const dedupe = sourceDedupeId(post.sourceId, post.sourceUrl);
  if (!dedupe || "error" in dedupe) return null;
  return `${post.lane}:${dedupe.id}`;
}

export function applyIngest(existing: StockPost[], items: unknown[], now = new Date()): IngestOutcome {
  const seen = new Set<string>();
  for (const post of existing) {
    const key = seenKey(post);
    if (key) seen.add(key);
  }

  const added: StockPost[] = [];
  const skipped: IngestSkip[] = [];
  const errors: IngestError[] = [];

  items.forEach((item, index) => {
    const parsed = parseItem(item, now);
    if ("error" in parsed) {
      errors.push({ index, message: parsed.error });
      return;
    }
    const key = seenKey(parsed.post);
    if (!key) {
      errors.push({ index, message: "元投稿の URL がありません。" });
      return;
    }
    if (seen.has(key)) {
      skipped.push({ index, sourceId: parsed.post.sourceId ?? key });
      return;
    }
    seen.add(key);
    added.push(parsed.post);
  });

  return {
    added,
    skipped,
    errors,
    posts: added.length > 0 ? [...added, ...existing] : existing,
  };
}
