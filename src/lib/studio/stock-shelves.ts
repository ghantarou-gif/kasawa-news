import type { Locale } from "@/lib/locale";

export const storyGenres = [
  {
    id: "",
    label: "すべて",
    blurb: "ジャンルごとに分かれています。11月25日より前の分は、これまでの在庫です。",
  },
  { id: "patriot", label: "愛国保守", blurb: "22時と18時に2本。1本につき2回書く。" },
  { id: "bridge", label: "日米の感動", blurb: "2時と4時に2本。1本につき2回書く。" },
  { id: "war", label: "アメリカの戦争", blurb: "6時と8時に2本。1本につき2回書く。" },
  { id: "object", label: "海を越えた物", blurb: "10時に2本。1日2本。1本につき2回書く。" },
  {
    id: "citizen",
    label: "一般市民の銃",
    blurb: "0時と20時に2本。1日4本。1本につき2回書く。Carbon 高。実写がなければ AI 生成。",
  },
  { id: "older", label: "これまでの在庫", blurb: "ジャンルを分ける前の在庫です。" },
] as const;

export const stockShelves = [
  {
    id: "story",
    name: "物語",
    blurb:
      "愛国保守は22時・18時で1日4本、日米の感動は2時・4時で1日4本、アメリカの戦争は6時・8時で1日4本、海を越えた物は10時に1日2本、一般市民の銃は0時・20時で1日4本、短い実話は12時に1本を2回出す。2回目は別の角度。未使用は16本まで。16本ある日は足さない。足りない日は1本だけ入る。行を開くと英語、和訳、画像、ポイント。コピーすると済が付く。",
    description: {
      ja: "愛国保守は22時・18時で1日4本、日米の感動は2時・4時で1日4本、アメリカの戦争は6時・8時で1日4本、海を越えた物は10時に1日2本、一般市民の銃は0時・20時で1日4本。NFLは14時と16時で1日4本。短い実話は12時に1本を2回出す。2回目は別の角度。未使用は16本まで。16本ある日は足さない。ほかの棚は自動の時刻に入っていない。",
      en: "Patriotic conservative stories at 22:00 and 18:00, four a day. Japan–US stories at 02:00 and 04:00, four a day. American wars at 06:00 and 08:00, four a day. Things that crossed the sea at 10:00, two a day. Armed citizens at 00:00 and 20:00, four a day. NFL at 14:00 and 16:00, four a day. Short true stories: one story at 12:00, posted twice from a different pair of eyes. Unused stops at sixteen. Other shelves are off the automatic clock.",
    },
  },
  {
    id: "modern",
    name: "現代",
    blurb: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    description: {
      ja: "自動の時刻には入っていません。入っている分はそのまま使えます。",
      en: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    },
  },
  {
    id: "athlete",
    name: "NFL",
    blurb: "14時と16時に2本。NFL。1本につき2回書く。本文を入れてから、実写を探す。",
    description: {
      ja: "14時と16時に2本。NFL。1本につき2回書く。",
      en: "14時と16時に2本。NFL。1本につき2回書く。",
    },
  },
  {
    id: "exec",
    name: "経営者",
    blurb: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    description: {
      ja: "自動の時刻には入っていません。入っている分はそのまま使えます。",
      en: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    },
  },
  {
    id: "actor",
    name: "俳優",
    blurb: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    description: {
      ja: "自動の時刻には入っていません。入っている分はそのまま使えます。",
      en: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    },
  },
  {
    id: "short",
    name: "短い実話",
    blurb: "12時に1本を2回出す。2回目は別の人の目。未使用は16本まで。16本ある日は足さない。足りない日は1本だけ入る。仕事と日付のある実話。同じ話は二度入れない。行を開くと英語、和訳、画像。コピーすると済が付く。",
    description: {
      ja: "12時に1本を2回出す。2回目は別の角度。未使用は16本まで。16本ある日は足さない。足りない日は1本だけ入る。",
      en: "One story at 12:00, posted twice from different eyes. Unused stops at sixteen. A full day adds nothing. A short day adds one.",
    },
  },
  {
    id: "ask",
    name: "返信",
    blurb: "自動の時刻には入っていません。入っている分はそのまま使えます。行を開くと英語、和訳、画像。コピーすると済が付く。",
    description: {
      ja: "自動の時刻には入っていません。入っている分はそのまま使えます。",
      en: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    },
  },
  {
    id: "culture",
    name: "文化",
    blurb: "自動の時刻には入っていません。入っている分はそのまま使えます。行を開くと英語、和訳、画像。コピーすると済が付く。",
    description: {
      ja: "自動の時刻には入っていません。入っている分はそのまま使えます。",
      en: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    },
  },
  {
    id: "spots",
    name: "スポット",
    blurb: "自動の時刻には入っていません。入っている分はそのまま使えます。行を開くと英語、和訳、画像。コピーすると済が付く。",
    description: {
      ja: "自動の時刻には入っていません。入っている分はそのまま使えます。",
      en: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    },
  },
  {
    id: "nyan",
    name: "NyanChu",
    blurb: "自動の時刻には入っていません。入っている分はそのまま使えます。行を開くと英語、和訳、画像。コピーすると済が付く。",
    description: {
      ja: "自動の時刻には入っていません。入っている分はそのまま使えます。",
      en: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    },
  },
  {
    id: "know",
    name: "知識",
    blurb: "自動の時刻には入っていません。入っている分はそのまま使えます。行を開くと英語、和訳、出典。コピーすると済が付く。",
    description: {
      ja: "自動の時刻には入っていません。入っている分はそのまま使えます。",
      en: "自動の時刻には入っていません。入っている分はそのまま使えます。",
    },
  },
  {
    id: "hits",
    name: "5万いいね",
    blurb:
      "未使用が上です。コピーすると済が付きます。夜2時30分（日本時間）に1本足します。短い一文と画像1枚です。画像は下書きです。投稿前に事実を見て、必要なら自分の写真に差し替えてください。",
    description: {
      ja: "短い一文と画像1枚の下書き。夜2時30分に1本足す。",
      en: "Short posts with one image. One draft added at 2:30 JST.",
    },
  },
] as const;

export type StockShelfId = (typeof stockShelves)[number]["id"];

const PATH_SHELVES = new Set<string>([
  "modern",
  "athlete",
  "exec",
  "actor",
  "short",
  "culture",
  "spots",
  "nyan",
  "know",
  "ask",
]);

export function isStockShelf(value: string): value is StockShelfId {
  return stockShelves.some((shelf) => shelf.id === value);
}

export function isStockPathShelf(value: string): value is Exclude<StockShelfId, "story" | "hits"> {
  return PATH_SHELVES.has(value);
}

export function stockShelfById(id: string) {
  return stockShelves.find((shelf) => shelf.id === id) ?? null;
}

export function stockShelfHref(locale: Locale, id: StockShelfId): string {
  if (id === "story") return `/${locale}/members/x/stock`;
  if (id === "hits") return `/${locale}/members/x/hits`;
  return `/${locale}/members/x/stock/${id}`;
}

export function stockPageTitle(locale: Locale, id: StockShelfId): string {
  const shelf = stockShelfById(id);
  const name = shelf?.name ?? id;
  if (id === "story") return locale === "ja" ? "投稿在庫 · 作業場" : "Post stock · Desk";
  if (id === "hits") return locale === "ja" ? "5万いいね · 作業場" : "50k likes · Desk";
  return locale === "ja" ? `${name} · 投稿在庫` : `${name} · Post stock`;
}

export function stockPageDescription(locale: Locale, id: StockShelfId): string {
  return stockShelfById(id)?.description[locale] ?? "";
}
