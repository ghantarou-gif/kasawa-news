import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberChrome } from "@/components/MemberChrome";
import { OverseasBoard } from "@/components/OverseasBoard";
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
    title: `${copy.memberNavOverseas} · ${copy.memberTitle}`,
    description: copy.memberBlurbOverseas,
    robots: { index: false, follow: false },
  };
}

export default async function MemberOverseasPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = t(locale);

  return (
    <MemberChrome
      locale={locale}
      current="overseas"
      title={copy.memberNavOverseas}
      lead={copy.memberBlurbOverseas}
    >
      <OverseasBoard locale={locale} />
    </MemberChrome>
  );
}
