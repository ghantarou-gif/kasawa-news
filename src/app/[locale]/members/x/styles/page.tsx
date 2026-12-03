import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ArtStyleBoard } from "@/components/ArtStyleBoard";
import { MemberChrome } from "@/components/MemberChrome";
import { isLocale } from "@/lib/locale";

const copy = {
  ja: {
    title: "画風 · 作業場",
    heading: "画風",
    description: "絵の指定に足す画風の名前。コピーすると日本語名と英語名が入る。",
  },
  en: {
    title: "Art styles · Desk",
    heading: "Art styles",
    description: "Style names to add to an image prompt. Copy gives the Japanese and English names.",
  },
} as const;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return {
    title: copy[locale].title,
    description: copy[locale].description,
    robots: { index: false, follow: false },
  };
}

export default async function MemberStylesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const text = copy[locale];

  return (
    <MemberChrome locale={locale} current="styles" title={text.heading} lead={text.description}>
      <ArtStyleBoard />
    </MemberChrome>
  );
}
