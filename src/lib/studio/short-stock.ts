import type { StockPost } from "./types";

export const SHORT_SHELF = "short";
export const SHORT_BUFFER = 5;

export type ShortCard = {
  id: string;
  text: string;
  gloss: string;
  points: string;
};

/** One new true story a day, and only while unused is under the buffer. */
export function shortTopUpCount(input: { unused: number; addedToday: boolean; queueLeft: number }): number {
  if (input.unused >= SHORT_BUFFER) return 0;
  if (input.addedToday) return 0;
  if (input.queueLeft < 1) return 0;
  return 1;
}

export function jstDay(now: Date): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(now);
}

function onShortShelf(post: Pick<StockPost, "shelf" | "lane">): boolean {
  return post.shelf === SHORT_SHELF || post.lane === SHORT_SHELF;
}

/**
 * Confirmed public incidents, not medal citations.
 * The same id is never inserted twice. Facts still get a check line before posting.
 */
export const SHORT_QUEUE: ShortCard[] = [
  {
    id: "short-juliane-koepcke",
    text: [
      "On December 24, 1971, a 17 year old girl fell out of a breaking airplane and walked out of the Peruvian rainforest eleven days later.",
      "",
      "Her name was Juliane Koepcke.",
      "",
      "She was flying home for Christmas with her mother on LANSA Flight 508 when lightning tore the plane apart over the jungle.",
      "",
      "She woke on the forest floor still strapped to her seat.",
      "",
      "She followed a stream because her father, a zoologist, had taught her that water runs toward people.",
      "",
      "Eleven days later, loggers found her.",
    ].join("\n"),
    gloss: "1971年12月24日、LANSA 508便。フリアーネ・ケプケ、17歳。ペルーの雨林を11日歩いて出た。母は同便で亡くなっている。投稿前に日付と便名を確認。",
    points: "2回目は同じ話の、席に縛られたまま目を覚ました朝。新しい人物にしない。",
  },
  {
    id: "short-steven-callahan",
    text: [
      "In February 1982, a sailor watched his small boat sink in the Atlantic and then lived 76 days in a life raft.",
      "",
      "His name was Steven Callahan.",
      "",
      "The boat was Napoleon Solo.",
      "",
      "He caught fish, patched the leaking raft, and kept a log of the water he had left.",
      "",
      "Fishermen pulled him out near Guadeloupe.",
    ].join("\n"),
    gloss: "1982年2月、スティーブン・キャラハン。船ナポレオン・ソロが大西洋で沈み、救命筏で76日。グアドループ沖で漁船に拾われた。投稿前に日数と船名を確認。",
    points: "2回目は同じ筏の、水の残量を書いた頁。新しい遭難にしない。",
  },
  {
    id: "short-joe-simpson",
    text: [
      "In 1985, high on Siula Grande in Peru, a climber crawled down the mountain on a broken leg after his partner cut the rope.",
      "",
      "His name was Joe Simpson.",
      "",
      "Simon Yates had held him on that rope through a storm until the weight started pulling both of them off the face.",
      "",
      "Yates cut it.",
      "",
      "Simpson fell into a crevasse, climbed out, and crawled back to camp.",
    ].join("\n"),
    gloss: "1985年、ペルーのシウラ・グランデ。ジョー・シンプソン。パートナーのサイモン・イェーツがロープを切り、シンプソンは這って戻った。投稿前に年と山の名前を確認。",
    points: "2回目は同じ夜の、ロープを切った側。別の登山にしない。",
  },
  {
    id: "short-aron-ralston",
    text: [
      "In late April 2003, a canyon hiker in Utah was pinned by a boulder and cut off his own forearm to get out.",
      "",
      "His name was Aron Ralston.",
      "",
      "He was alone in Bluejohn Canyon.",
      "",
      "The rock had trapped his right arm against the wall.",
      "",
      "He ran out of water, then used a dull blade on the arm, and walked out to the searchers.",
    ].join("\n"),
    gloss: "2003年4月末、ユタ州ブルージョン峡谷。アロン・ラルストン。右腕を岩に挟まれ、前腕を切って出た。投稿前に月と峡谷の名前を確認。",
    points: "2回目は同じ岩の、水が尽きた朝。別の事故にしない。",
  },
  {
    id: "short-chilean-miners",
    text: [
      "On August 5, 2010, the San José mine near Copiapó collapsed and 33 men were still alive under the rock.",
      "",
      "They were miners on an ordinary shift.",
      "",
      "For 17 days the surface did not know if anyone below was breathing.",
      "",
      "A drill broke into their refuge, and a note came back up: all 33 were alive.",
      "",
      "They came out on October 13, 2010, after 69 days underground.",
    ].join("\n"),
    gloss: "2010年8月5日、コピアポ近郊のサンホセ鉱山。33人。10月13日に69日ぶりに出た。投稿前に日付と人数を確認。",
    points: "2回目は同じ穴の、ドリルが届いた日のメモ。別の鉱山にしない。",
  },
];

export function nextShortCard(
  posts: Pick<StockPost, "id" | "shelf" | "lane" | "copiedAt" | "createdAt">[],
  now: Date,
): ShortCard | null {
  const shelf = posts.filter(onShortShelf);
  const unused = shelf.filter((post) => !post.copiedAt).length;
  const today = jstDay(now);
  const addedToday = shelf.some((post) => jstDay(new Date(post.createdAt)) === today);
  const have = new Set(shelf.map((post) => post.id));
  const queueLeft = SHORT_QUEUE.filter((card) => !have.has(card.id)).length;
  if (shortTopUpCount({ unused, addedToday, queueLeft }) !== 1) return null;
  return SHORT_QUEUE.find((card) => !have.has(card.id)) ?? null;
}

export function cardToPost(card: ShortCard, now: Date): StockPost {
  return {
    id: card.id,
    text: card.text,
    gloss: card.gloss,
    points: card.points,
    templateId: "",
    templateName: "短い実話",
    createdAt: now.toISOString(),
    copiedAt: null,
    lane: SHORT_SHELF,
    shelf: SHORT_SHELF,
  };
}
