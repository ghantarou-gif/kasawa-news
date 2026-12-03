import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MemberBuzzPack } from "@/components/MemberBuzzPack";
import { MemberChrome } from "@/components/MemberChrome";
import { publicHref } from "@/lib/hosting";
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
    title: `${copy.memberNavPack} · ${copy.memberTitle}`,
    description: copy.memberBlurbPack,
    robots: { index: false, follow: false },
  };
}

export default async function MemberPackPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const copy = t(locale);

  return (
    <MemberChrome locale={locale} current="pack" title={copy.memberNavPack} lead={copy.memberBlurbPack}>
      <MemberBuzzPack
        locale={locale}
        zipHref={publicHref("/tools/X-TL-ID-Recorder.zip")}
        buzzHref={publicHref("/buzz.html")}
      />
    </MemberChrome>
  );
}
