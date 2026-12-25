"use client";

import { useSearchParams } from "next/navigation";
import { AdSlot } from "@/components/AdSlot";
import { GenreChips } from "@/components/DeskHeader";
import { TopStories } from "@/components/TopStories";
import { YahooTopPicks } from "@/components/YahooTopPicks";
import { isYahooTopPick } from "@/lib/day-cap";
import { excludeMinorSports, sortDomesticFirst } from "@/lib/feed-order";
import { isGenre, type GenreId } from "@/lib/genres";
import type { Article } from "@/lib/types";
import type { Locale } from "@/lib/locale";

export function DayDeskFeed({
  items,
  locale,
  date,
  counts,
  total,
  yahooPicks = [],
}: {
  items: Article[];
  locale: Locale;
  date: string;
  counts?: Partial<Record<GenreId, number>>;
  total?: number;
  yahooPicks?: Article[];
}) {
  const query = useSearchParams();
  const raw = query.get("desk");
  const desk = raw && isGenre(raw) ? raw : undefined;
  const scoped = desk ? items.filter((article) => article.desks.includes(desk)) : items;
  const base = desk === "sports" ? scoped : excludeMinorSports(scoped);
  const visiblePicks = desk ? [] : yahooPicks;
  const feedItems = sortDomesticFirst(base.filter((article) => !isYahooTopPick(article)));

  return (
    <>
      <div className="mt-5">
        <GenreChips
          locale={locale}
          latestDate={date}
          active={desk ?? "all"}
          counts={counts}
          total={total}
        />
      </div>
      <AdSlot placement="feed" className="mt-6" />
      <YahooTopPicks items={visiblePicks} locale={locale} />
      {feedItems.length > 0 || visiblePicks.length === 0 ? (
        <TopStories items={feedItems} locale={locale} headings={false} />
      ) : null}
    </>
  );
}
