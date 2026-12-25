import type { StockImage, StockPost } from "./types";

export const UNCATEGORIZED = "未分類";

export function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

export function postText(post: Pick<StockPost, "text" | "body">): string {
  const text = typeof post.text === "string" ? post.text.trim() : "";
  if (text) return post.text;
  return typeof post.body === "string" ? post.body : "";
}

export function postTitle(post: Pick<StockPost, "title" | "templateName" | "text" | "body">): string {
  const title = typeof post.title === "string" ? post.title.trim() : "";
  if (title) return title;
  const template = typeof post.templateName === "string" ? post.templateName.trim() : "";
  if (template) return template;
  const first = postText(post)
    .split("\n")
    .map((line) => line.trim())
    .find(Boolean);
  return first || "無題";
}

export function postCategory(post: Pick<StockPost, "category">): string {
  const category = typeof post.category === "string" ? post.category.trim() : "";
  return category || UNCATEGORIZED;
}

export function postCopied(post: Pick<StockPost, "copiedAt" | "status">): boolean {
  if (post.copiedAt) return true;
  return post.status === "copied";
}

export function postPoints(post: Pick<StockPost, "points">): string[] {
  if (Array.isArray(post.points)) {
    return post.points.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  }
  if (typeof post.points === "string" && post.points.trim()) {
    return post.points
      .split(/\n+/)
      .map((line) => line.replace(/^\s*[-*・]\s*/, "").trim())
      .filter(Boolean);
  }
  return [];
}

export function imageSrc(image: StockImage | null | undefined): string {
  if (!image) return "";
  const url = typeof image.url === "string" ? image.url.trim() : "";
  if (url) return url;
  return typeof image.src === "string" ? image.src.trim() : "";
}

export function postImages(post: Pick<StockPost, "images" | "imageUrl">): StockImage[] {
  const images = Array.isArray(post.images) ? post.images.filter((image) => imageSrc(image)) : [];
  if (images.length > 0) return images;
  if (typeof post.imageUrl === "string" && post.imageUrl.trim()) {
    return [{ url: post.imageUrl.trim(), src: post.imageUrl.trim() }];
  }
  return [];
}

export function quoteHref(post: Pick<StockPost, "quoteUrl">): string {
  const raw = typeof post.quoteUrl === "string" ? post.quoteUrl.trim() : "";
  if (!raw) return "";
  try {
    const url = new URL(raw);
    if (url.protocol !== "http:" && url.protocol !== "https:") return "";
    return url.toString();
  } catch {
    return "";
  }
}

function optString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function asImages(value: unknown): StockImage[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const images = value.flatMap((item) => {
    const row = asRecord(item);
    if (!row) return [];
    const url = optString(row.url) ?? optString(row.src);
    if (!url) return [];
    return [
      {
        url,
        src: url,
        alt: optString(row.alt) ?? undefined,
        credit: optString(row.credit) ?? undefined,
        sourceUrl: optString(row.sourceUrl) ?? undefined,
      } satisfies StockImage,
    ];
  });
  return images.length > 0 ? images : undefined;
}

function asPoints(value: unknown): string[] | string | undefined {
  if (typeof value === "string" && value.trim()) return value;
  if (!Array.isArray(value)) return undefined;
  const points = value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  return points.length > 0 ? points : undefined;
}

/** Accept posts-v2 rows and older stock rows. Body-only posts still load. */
export function normalizeStockPost(value: unknown): StockPost | null {
  const row = asRecord(value);
  if (!row || typeof row.id !== "string" || !row.id.trim()) return null;
  const text = typeof row.text === "string" ? row.text : "";
  const body = typeof row.body === "string" ? row.body : "";
  if (!text.trim() && !body.trim()) return null;

  const copiedAt =
    typeof row.copiedAt === "string" && row.copiedAt.trim()
      ? row.copiedAt
      : row.status === "copied"
        ? typeof row.createdAt === "string"
          ? row.createdAt
          : new Date(0).toISOString()
        : null;

  return {
    ...(row as StockPost),
    id: row.id,
    text: text.trim() ? text : body,
    body: body.trim() ? body : text,
    gloss: typeof row.gloss === "string" ? row.gloss : "",
    templateId: typeof row.templateId === "string" ? row.templateId : "",
    templateName: typeof row.templateName === "string" ? row.templateName : "",
    title: typeof row.title === "string" ? row.title : undefined,
    category: typeof row.category === "string" ? row.category : undefined,
    createdAt: typeof row.createdAt === "string" && row.createdAt ? row.createdAt : new Date(0).toISOString(),
    copiedAt,
    status: typeof row.status === "string" ? row.status : copiedAt ? "copied" : "stock",
    quoteUrl: optString(row.quoteUrl),
    embedUrl: optString(row.embedUrl),
    geminiUrl: optString(row.geminiUrl),
    bot: optString(row.bot),
    source: optString(row.source),
    points: asPoints(row.points),
    images: asImages(row.images),
    lane: typeof row.lane === "string" ? row.lane : null,
    shelf: typeof row.shelf === "string" ? row.shelf : null,
    isTrend: typeof row.isTrend === "boolean" ? row.isTrend : undefined,
    isTrendSchedule: typeof row.isTrendSchedule === "boolean" ? row.isTrendSchedule : undefined,
    scheduledAt: optString(row.scheduledAt),
    scheduledDate: optString(row.scheduledDate),
    scheduledTime: optString(row.scheduledTime),
    postOrder: asPostOrder(row.postOrder),
    trendReason: optString(row.trendReason),
    selectionReason: optString(row.selectionReason),
    whySelected: optString(row.whySelected),
    trendKeyword: optString(row.trendKeyword),
  };
}

export function postTrendKeyword(post: Pick<StockPost, "trendKeyword">): string {
  return typeof post.trendKeyword === "string" ? post.trendKeyword.trim() : "";
}

export function postTrendReason(
  post: Pick<StockPost, "trendReason" | "selectionReason" | "whySelected">,
): string {
  for (const value of [post.trendReason, post.selectionReason, post.whySelected]) {
    if (typeof value === "string" && value.trim()) return value.trim();
  }
  return "";
}

function asPostOrder(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) return Math.trunc(value);
  if (typeof value === "string" && /^\d+$/.test(value.trim())) return Number(value.trim());
  return null;
}

export function normalizeStockPosts(value: unknown): StockPost[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    const post = normalizeStockPost(item);
    return post ? [post] : [];
  });
}
