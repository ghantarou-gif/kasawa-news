import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberChrome } from "@/components/MemberChrome";
import { OverseasBoard } from "@/components/OverseasBoard";
import { StockBoard } from "@/components/StockBoard";
import { isLocale } from "@/lib/locale";
import { replyShelfNote } from "@/lib/studio/story-stock";
import { stockPageTitle } from "@/lib/studio/stock-shelves";
import { shelfCounts } from "@/lib/studio/stock";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: stockPageTitle(locale, "ask"),
    description: replyShelfNote(locale),
    robots: { index: false, follow: false },
  };
}

export default async function MemberAskStockPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <MemberChrome locale={locale} current="stock" title="返信">
      <p className="mb-6 max-w-2xl text-[17px] leading-8 text-muted">{replyShelfNote(locale)}</p>
      <OverseasBoard locale={locale} />
      <div className="mt-10">
        <StockBoard shelf="ask" counts={await shelfCounts()} />
      </div>
    </MemberChrome>
  );
}
