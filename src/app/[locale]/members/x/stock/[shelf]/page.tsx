import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberChrome } from "@/components/MemberChrome";
import { StockBoard } from "@/components/StockBoard";
import { isLocale } from "@/lib/locale";
import { isStockPathShelf, stockPageDescription, stockPageTitle, stockShelfById } from "@/lib/studio/stock-shelves";
import { shelfCounts } from "@/lib/studio/stock";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string; shelf: string }>;
}): Promise<Metadata> {
  const { locale, shelf } = await params;
  if (!isLocale(locale) || !isStockPathShelf(shelf)) return {};
  return {
    title: stockPageTitle(locale, shelf),
    description: stockPageDescription(locale, shelf),
    robots: { index: false, follow: false },
  };
}

export default async function MemberStockShelfPage({
  params,
}: {
  params: Promise<{ locale: string; shelf: string }>;
}) {
  const { locale, shelf } = await params;
  if (!isLocale(locale) || !isStockPathShelf(shelf)) notFound();
  const meta = stockShelfById(shelf);

  return (
    <MemberChrome locale={locale} current="stock" title={meta?.name ?? "投稿在庫"}>
      <StockBoard shelf={shelf} counts={await shelfCounts()} />
    </MemberChrome>
  );
}
