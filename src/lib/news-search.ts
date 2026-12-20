import type { Desk } from "./config";
import type { Article } from "./types";

/** Body kept in the search index. Enough to catch a name that never made the headline. */
export const SEARCH_BODY_CHARS = 2000;

export type SearchDoc = {
  id: string;
  title: string;
  excerpt: string;
  body: string;
  source: string;
  publishedAt: string | null;
  desks: Desk[];
};

export function toSearchDoc(article: Article): SearchDoc {
  return {
    id: article.id,
    title: article.title,
    excerpt: article.excerpt,
    body: article.body.slice(0, SEARCH_BODY_CHARS),
    source: article.source,
    publishedAt: article.publishedAt,
    desks: article.desks,
  };
}

export function foldSearchText(value: string): string {
  return value.normalize("NFKC").toLowerCase();
}

export function searchTerms(query: string): string[] {
  return foldSearchText(query)
    .split(/\s+/)
    .map((term) => term.trim())
    .filter(Boolean);
}

function haystack(doc: SearchDoc): string {
  return foldSearchText([doc.title, doc.excerpt, doc.source, doc.body].join("\n"));
}

function titleHits(doc: SearchDoc, terms: string[]): number {
  const title = foldSearchText(doc.title);
  return terms.filter((term) => title.includes(term)).length;
}

function publishedMs(doc: SearchDoc): number {
  const time = doc.publishedAt ? Date.parse(doc.publishedAt) : Number.NaN;
  return Number.isNaN(time) ? 0 : time;
}

/** Every word must appear. Headline hits rank above body-only hits, then newest first. */
export function searchNews(docs: SearchDoc[], query: string): SearchDoc[] {
  const terms = searchTerms(query);
  if (terms.length === 0) return [];
  return docs
    .filter((doc) => {
      const hay = haystack(doc);
      return terms.every((term) => hay.includes(term));
    })
    .sort((left, right) => {
      const byTitle = titleHits(right, terms) - titleHits(left, terms);
      if (byTitle !== 0) return byTitle;
      return publishedMs(right) - publishedMs(left);
    });
}
