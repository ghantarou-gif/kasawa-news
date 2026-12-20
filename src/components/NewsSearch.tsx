"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { articleHubPath } from "@/lib/article-id";
import { genres, primaryGenre } from "@/lib/genres";
import { newsSearchHref } from "@/lib/hosting";
import { t } from "@/lib/i18n";
import type { Locale } from "@/lib/locale";
import { searchNews, type SearchDoc } from "@/lib/news-search";
import { formatWhen } from "@/lib/time";

export function NewsSearch({ locale, docs }: { locale: Locale; docs: SearchDoc[] }) {
  const copy = t(locale);
  const params = useSearchParams();
  const query = (params.get("q") ?? "").trim();
  const results = searchNews(docs, query);

  return (
    <section className="break-words py-6 sm:py-8">
      <h1 className="font-display text-[clamp(1.7rem,6vw,2.8rem)] leading-tight tracking-[-0.03em]">
        {copy.search}
      </h1>
      <p className="mt-3 max-w-2xl text-[15px] leading-7 text-muted">{copy.searchLead}</p>

      <form
        action={newsSearchHref(locale)}
        method="get"
        role="search"
        className="news-search mt-5"
      >
        <label className="sr-only" htmlFor="news-search-q">
          {copy.search}
        </label>
        <input
          id="news-search-q"
          name="q"
          type="search"
          defaultValue={query}
          placeholder={copy.searchPlaceholder}
          autoComplete="off"
        />
        <button type="submit">{copy.searchSubmit}</button>
      </form>

      {!query ? (
        <p className="py-12 text-center text-muted">{copy.searchPrompt}</p>
      ) : results.length === 0 ? (
        <p className="py-12 text-center text-muted">{copy.searchEmpty}</p>
      ) : (
        <>
          <p className="mt-6 font-sans text-[13px] text-muted">
            {copy.searchCount.replace("{count}", String(results.length))}
          </p>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {results.map((doc) => {
              const genre = primaryGenre(doc.desks);
              const genreMeta = genres.find((item) => item.id === genre);
              const snippet = doc.excerpt || doc.body;
              return (
                <li key={doc.id} className="py-4">
                  <p className="font-sans text-[11px] tracking-[0.12em] uppercase text-muted">
                    {doc.source}
                    {genreMeta ? (
                      <>
                        <span className="mx-2 text-ink/25">·</span>
                        {genreMeta.emoji} {copy[genreMeta.id]}
                      </>
                    ) : null}
                    {doc.publishedAt ? (
                      <>
                        <span className="mx-2 text-ink/25">·</span>
                        {formatWhen(doc.publishedAt, locale)}
                      </>
                    ) : null}
                  </p>
                  <Link
                    href={articleHubPath(locale, doc.id)}
                    className="mt-1 block font-display text-[1.15rem] leading-snug tracking-[-0.02em] hover:text-accent"
                  >
                    {doc.title}
                  </Link>
                  {snippet ? (
                    <p className="mt-1 line-clamp-2 text-[14px] leading-6 text-muted">{snippet}</p>
                  ) : null}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </section>
  );
}
