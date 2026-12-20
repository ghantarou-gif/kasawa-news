import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ARCHIVE_KEEP_MS, isPaywalledUrl } from "./config";
import { isYahooTopPick } from "./day-cap";
import { feeds } from "./feeds";
import { articleAgeMs } from "./time";
import type { Article } from "./types";

const STORE_PATH = path.join(process.cwd(), "data", "headlines.json");

/** Warm-instance cache; helps on serverless when disk writes do not persist. */
let memoryStore: Article[] | null = null;

let chain: Promise<void> = Promise.resolve();

function enqueue<T>(work: () => Promise<T>): Promise<T> {
  let result!: Promise<T>;
  chain = chain.then(
    () => {
      result = work();
      return result.then(
        () => undefined,
        () => undefined,
      );
    },
    () => {
      result = work();
      return result.then(
        () => undefined,
        () => undefined,
      );
    },
  );
  return chain.then(() => result);
}

async function readAll(): Promise<Article[]> {
  if (memoryStore) return memoryStore;
  try {
    const raw = await readFile(STORE_PATH, "utf8");
    const parsed = JSON.parse(raw) as Article[];
    const list = Array.isArray(parsed) ? parsed : [];
    memoryStore = list.map((article) => ({
      ...article,
      excerpt: article.excerpt ?? "",
      body: article.body ?? "",
    }));
    return list;
  } catch {
    return [];
  }
}

async function writeAll(articles: Article[]): Promise<void> {
  memoryStore = articles;
  try {
    await mkdir(path.dirname(STORE_PATH), { recursive: true });
    await writeFile(STORE_PATH, JSON.stringify(articles), "utf8");
  } catch {
    /* Netlify/serverless: keep in-memory only for this instance */
  }
}

function union<T>(left: T[], right: T[]): T[] {
  return [...new Set([...left, ...right])];
}

function keepYahooPicksSource(previous: Article, incoming: Article): string {
  if (
    previous.sourceId === "yahoo-picks" ||
    incoming.sourceId === "yahoo-picks" ||
    previous.id.startsWith("yahoo-picks:") ||
    incoming.id.startsWith("yahoo-picks:")
  ) {
    return "yahoo-picks";
  }
  return incoming.sourceId;
}

function longerText(next?: string, previous?: string): string {
  const incoming = next?.trim() ?? "";
  const stored = previous?.trim() ?? "";
  return incoming.length >= stored.length ? incoming : stored;
}

export async function mergeArticles(incoming: Article[]): Promise<Article[]> {
  return enqueue(async () => {
    const now = new Date().toISOString();
    const byUrl = new Map<string, Article>();

    for (const article of await readAll()) {
      byUrl.set(article.url, article);
    }

    for (const article of incoming) {
      const previous = byUrl.get(article.url);
      if (!previous) {
        byUrl.set(article.url, { ...article, firstSeenAt: now });
        continue;
      }
      byUrl.set(article.url, {
        ...previous,
        title: article.title || previous.title,
        excerpt: longerText(article.excerpt, previous.excerpt),
        body: longerText(article.body, previous.body),
        bodyComplete: Boolean(previous.bodyComplete || article.bodyComplete),
        publishedAt: article.publishedAt ?? previous.publishedAt,
        source: article.source,
        sourceId: keepYahooPicksSource(previous, article),
        image: article.image || previous.image,
        desks: union(previous.desks, article.desks),
        locales: union(previous.locales, article.locales),
        rank: article.sourceId === "yahoo-picks" ? article.rank : (previous.rank ?? article.rank),
      });
    }

    const knownIds = new Set(feeds.map((feed) => feed.id));
    const kept = [...byUrl.values()].filter(
      (article) =>
        knownIds.has(article.sourceId) &&
        !isPaywalledUrl(article.url) &&
        articleAgeMs(article) <= ARCHIVE_KEEP_MS,
    );
    const currentPickUrls = new Set(
      incoming.filter((article) => article.sourceId === "yahoo-picks").map((article) => article.url),
    );
    if (currentPickUrls.size > 0) {
      for (const article of kept) {
        if (isYahooTopPick(article) && !currentPickUrls.has(article.url)) {
          delete article.rank;
        }
      }
    }
    await writeAll(kept);
    return kept;
  });
}
