import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberChrome } from "@/components/MemberChrome";
import { StoryStock } from "@/components/StoryStock";
import { t } from "@/lib/i18n";
import { isLocale } from "@/lib/locale";
import { replyShelfNote } from "@/lib/studio/story-stock";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: locale === "ja" ? "返信 · 投稿在庫" : "Replies · Post stock",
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
  const copy = t(locale);

  return (
    <MemberChrome locale={locale} current="stock" title={copy.memberNavStock}>
      <StoryStock locale={locale} initialGenre="ask" />
    </MemberChrome>
  );
}
