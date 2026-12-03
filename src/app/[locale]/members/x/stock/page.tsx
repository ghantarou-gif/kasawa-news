import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberChrome } from "@/components/MemberChrome";
import { StockBoard } from "@/components/StockBoard";
import { isLocale } from "@/lib/locale";
import { stockPageDescription, stockPageTitle } from "@/lib/studio/stock-shelves";
import { shelfCounts } from "@/lib/studio/stock";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: stockPageTitle(locale, "story"),
    description: stockPageDescription(locale, "story"),
    robots: { index: false, follow: false },
  };
}

export default async function MemberStockPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ genre?: string }>;
}) {
  const { locale } = await params;
  const { genre } = await searchParams;
  if (!isLocale(locale)) notFound();

  return (
    <MemberChrome locale={locale} current="stock" title="投稿在庫">
      <StockBoard shelf="story" genre={typeof genre === "string" ? genre : ""} counts={await shelfCounts()} />
    </MemberChrome>
  );
}
