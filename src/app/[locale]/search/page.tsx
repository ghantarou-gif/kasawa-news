import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { NewsSearch } from "@/components/NewsSearch";
import { t } from "@/lib/i18n";
import { isLocale } from "@/lib/locale";
import { toSearchDoc } from "@/lib/news-search";
import { listCappedArticles } from "@/lib/rss";

export const revalidate = 1800;

export function generateStaticParams() {
  return [{ locale: "ja" }, { locale: "en" }];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const copy = t(locale);
  return {
    title: copy.search,
    description: copy.searchLead,
  };
}

export default async function NewsSearchPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const docs = (await listCappedArticles(locale)).map(toSearchDoc);

  return (
    <Suspense fallback={<p className="py-12 text-center text-muted">{t(locale).search}</p>}>
      <NewsSearch locale={locale} docs={docs} />
    </Suspense>
  );
}
