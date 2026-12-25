import { postCopied, postText } from "./stock-post";
import { parseTrendSchedule, type TrendSchedule } from "./stock-trend";
import type { StockPost } from "./types";

const URL_RE = /https?:\/\/[^\s<>"']+/gi;

function text(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

function httpUrl(value: unknown): URL | null {
  const raw = text(value);
  if (!raw) return null;
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    return url;
  } catch {
    return null;
  }
}

export function isXHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^www\./, "");
  return host === "x.com" || host === "twitter.com" || host.endsWith(".x.com") || host.endsWith(".twitter.com");
}

export function isXUrl(value: unknown): boolean {
  const url = httpUrl(value);
  return Boolean(url && isXHost(url.hostname));
}

function statusIdFromUrl(value: unknown): string | null {
  const url = httpUrl(value);
  if (!url || !isXHost(url.hostname)) return null;
  const match = url.pathname.match(/\/status\/(\d{6,22})(?:\/|$)/);
  return match?.[1] ?? null;
}

function handleFromUrl(value: unknown): string {
  const url = httpUrl(value);
  if (!url || !isXHost(url.hostname)) return "";
  const handle = url.pathname.split("/").filter(Boolean)[0] ?? "";
  return /^[A-Za-z0-9_]{1,15}$/.test(handle) ? handle : "";
}

function canonicalXUrl(value: unknown, embed: boolean): string {
  const url = httpUrl(value);
  if (!url || !isXHost(url.hostname)) return "";
  const statusId = statusIdFromUrl(url.toString());
  if (!statusId) return "";
  const handle = handleFromUrl(url.toString()) || "i";
  const path = embed ? `/${handle}/status/${statusId}/video/1` : `/${handle}/status/${statusId}`;
  return `https://x.com${path}`;
}

export type VideoXSource = {
  statusUrl: string;
  embedUrl: string;
};

export function videoXSource(
  post: Pick<StockPost, "sourceUrl" | "embedUrl" | "quoteUrl" | "sourceHandle">,
): VideoXSource | null {
  const candidates = [post.embedUrl, post.quoteUrl, post.sourceUrl];
  for (const candidate of candidates) {
    if (!isXUrl(candidate)) continue;
    const statusUrl = canonicalXUrl(candidate, false);
    const embedUrl = canonicalXUrl(candidate, true);
    if (!statusUrl || !embedUrl) continue;
    const handle = text(post.sourceHandle).replace(/^@/, "");
    if (handle && statusUrl.includes("/i/status/")) {
      return {
        statusUrl: statusUrl.replace("/i/status/", `/${handle}/status/`),
        embedUrl: embedUrl.replace("/i/status/", `/${handle}/status/`),
      };
    }
    return { statusUrl, embedUrl };
  }
  return null;
}

function scheduleFromLoose(raw: string, post: StockPost): TrendSchedule | null {
  const value = raw.trim();
  if (!value) return null;
  if (!/\d{1,2}[:/.-]\d{1,2}/.test(value) && !/\d{1,2}:\d{2}/.test(value)) return null;
  return parseTrendSchedule({
    ...post,
    scheduledDate: post.scheduledDate || value,
    scheduledTime: post.scheduledTime || value,
    category: post.category || value,
    title: post.title || value,
  });
}

export function videoSchedule(post: StockPost): TrendSchedule | null {
  if (text(post.scheduledAt) || text(post.scheduledDate) || text(post.scheduledTime)) {
    return parseTrendSchedule(post);
  }
  const region = text(post.region);
  if (region && region !== "海外" && region !== "日本") {
    const fromRegion = scheduleFromLoose(region, post);
    if (fromRegion?.dateKey || fromRegion?.timeLabel) return fromRegion;
  }
  const gloss = text(post.gloss);
  const marked = gloss.match(/【\s*推奨\s*([^】]+)】/);
  if (marked?.[1]) {
    const fromGloss = scheduleFromLoose(marked[1], post);
    if (fromGloss?.dateKey || fromGloss?.timeLabel) return fromGloss;
  }
  return null;
}

export function videoSlotLabel(post: StockPost): string {
  const region = text(post.region);
  const match = region.match(/[（(]([^）)]+)[）)]/);
  return match?.[1]?.trim() ?? "";
}

function uniqueUrls(values: Array<string | null | undefined>): string[] {
  const seen = new Set<string>();
  const urls: string[] = [];
  for (const value of values) {
    const raw = text(value);
    if (!raw) continue;
    const key = raw.replace(/\/+$/, "").toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    urls.push(raw);
  }
  return urls;
}

export function videoRelatedUrls(post: StockPost): string[] {
  const source = videoXSource(post);
  return uniqueUrls([
    post.sourceUrl,
    post.embedUrl,
    post.quoteUrl,
    source?.statusUrl,
    source?.embedUrl,
    source ? source.statusUrl.replace("https://x.com/", "https://twitter.com/") : "",
    source ? source.embedUrl.replace("https://x.com/", "https://twitter.com/") : "",
  ]);
}

function stripUrlNoise(value: string, urls: string[]): string {
  let next = value;
  for (const url of urls) {
    const escaped = url.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    next = next.replace(new RegExp(escaped, "gi"), "");
  }
  next = next.replace(URL_RE, (found) => (isXUrl(found) ? "" : found));
  next = next
    .split("\n")
    .map((line) =>
      line
        .replace(/引用元[・･]?埋め込みリンク\s*[:：]?\s*/g, "")
        .replace(/引用元（X埋め込みURL）\s*[:：]?\s*/g, "")
        .replace(/X埋め込みURL\s*[:：]?\s*/g, "")
        .trimEnd(),
    )
    .filter((line, index, lines) => line.trim() || (index > 0 && index < lines.length - 1 && lines[index - 1]?.trim()))
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  return next;
}

export function videoDisplayText(post: StockPost): string {
  return stripUrlNoise(postText(post), videoRelatedUrls(post));
}

export function videoDisplayGloss(post: StockPost): string {
  return stripUrlNoise(text(post.gloss), videoRelatedUrls(post));
}

export function videoCopyText(post: StockPost): string {
  const body = videoDisplayText(post) || postText(post);
  const source = videoXSource(post);
  if (!source) return body;
  if (body.includes(source.embedUrl)) return body;
  return `${body}\n\n${source.embedUrl}`.trim();
}

export function sortVideoPosts(posts: StockPost[]): StockPost[] {
  return [...posts].sort((a, b) => {
    const aCopied = postCopied(a) ? 1 : 0;
    const bCopied = postCopied(b) ? 1 : 0;
    if (aCopied !== bCopied) return aCopied - bCopied;
    const left = videoSchedule(a);
    const right = videoSchedule(b);
    if (left && right) {
      if (left.sortDate !== right.sortDate) return left.sortDate.localeCompare(right.sortDate);
      if (left.sortMinutes !== right.sortMinutes) return left.sortMinutes - right.sortMinutes;
      if (left.sortOrder !== right.sortOrder) return left.sortOrder - right.sortOrder;
    } else if (left && !right) {
      return -1;
    } else if (!left && right) {
      return 1;
    }
    return b.createdAt.localeCompare(a.createdAt);
  });
}
