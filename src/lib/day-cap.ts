import type { Article } from "./types";

export function isYahooTopPick(
  article: Pick<Article, "id" | "sourceId">,
): boolean {
  return article.sourceId === "yahoo-picks" || article.id.startsWith("yahoo-picks:");
}

function publishedMs(article: Article): number {
  const time = Date.parse(article.publishedAt ?? article.firstSeenAt);
  return Number.isNaN(time) ? 0 : time;
}

function sortNewest(articles: Article[]): Article[] {
  return [...articles].sort((left, right) => publishedMs(right) - publishedMs(left));
}

/** Picks that were in the latest Yahoo top-picks feed. */
export function currentYahooTopPicks(articles: Article[]): Article[] {
  return sortYahooTopPicks(
    articles.filter((article) => isYahooTopPick(article) && typeof article.rank === "number"),
  );
}

/** Yahoo's editorial order when the feed rank is known, otherwise newest first. */
export function sortYahooTopPicks(articles: Article[]): Article[] {
  return [...articles].sort((left, right) => {
    const leftRank = left.rank ?? Number.POSITIVE_INFINITY;
    const rightRank = right.rank ?? Number.POSITIVE_INFINITY;
    if (leftRank !== rightRank) return leftRank - rightRank;
    return publishedMs(right) - publishedMs(left);
  });
}

/**
 * Keep the newest stories from each outlet, and always keep Yahoo!ニュースの主要.
 * Those picks share the Yahoo!ニュース name with the category feeds, so a plain
 * per-outlet cap drops them as soon as newer category items arrive.
 */
export function capDay(articles: Article[], perSource: number): Article[] {
  const picks = articles.filter(isYahooTopPick);
  const seen = new Map<string, number>();
  const kept: Article[] = [];
  for (const article of sortNewest(articles.filter((item) => !isYahooTopPick(item)))) {
    const count = seen.get(article.source) ?? 0;
    if (count >= perSource) continue;
    seen.set(article.source, count + 1);
    kept.push(article);
  }
  const keptIds = new Set(kept.map((article) => article.id));
  for (const pick of picks) {
    if (keptIds.has(pick.id)) continue;
    kept.push(pick);
    keptIds.add(pick.id);
  }
  return sortNewest(kept);
}
