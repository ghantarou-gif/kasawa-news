import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberChrome } from "@/components/MemberChrome";
import { StockBoard } from "@/components/StockBoard";
import { t } from "@/lib/i18n";
import { isLocale } from "@/lib/locale";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const copy = t(locale);
  return {
    title: `${copy.memberNavHits} · ${copy.memberTitle}`,
    description: copy.memberBlurbHits,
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
  const copy = t(locale);

  return (
    <MemberChrome locale={locale} current="hits" title={copy.memberNavHits} lead={copy.memberBlurbHits}>
      <StockBoard lane="hits" />
    </MemberChrome>
  );
}
