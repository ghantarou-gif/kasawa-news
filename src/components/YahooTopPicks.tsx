import Link from "next/link";
import { articleHubPath } from "@/lib/article-id";
import { t } from "@/lib/i18n";
import type { Locale } from "@/lib/locale";
import { formatWhen } from "@/lib/time";
import type { Article } from "@/lib/types";

export function YahooTopPicks({
  items,
  locale,
}: {
  items: Article[];
  locale: Locale;
}) {
  if (items.length === 0) return null;
  const copy = t(locale);

  return (
    <section aria-labelledby="yahoo-top-heading" className="mt-6">
      <h2 id="yahoo-top-heading" className="section-heading">
        <span className="section-heading-bar" aria-hidden />
        {copy.yahooTop}
      </h2>
      <ol className="headline-list mt-3">
        {items.map((article) => {
          const hub = articleHubPath(locale, article.id);
          return (
            <li key={article.id} className="headline-row">
              <Link href={hub} className="headline-link">
                <div className="headline-text">
                  <span className="headline-title">{article.title}</span>
                  <div className="headline-meta">
                    <span>{article.source}</span>
                    <span>{formatWhen(article.publishedAt ?? article.firstSeenAt, locale)}</span>
                  </div>
                </div>
              </Link>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
