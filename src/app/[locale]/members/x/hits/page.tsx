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
    title: stockPageTitle(locale, "hits"),
    description: stockPageDescription(locale, "hits"),
    robots: { index: false, follow: false },
  };
}

export default async function MemberHitsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <MemberChrome locale={locale} current="hits" title={locale === "ja" ? "5万いいね" : "50k likes"}>
      <StockBoard shelf="hits" counts={await shelfCounts()} />
    </MemberChrome>
  );
}
