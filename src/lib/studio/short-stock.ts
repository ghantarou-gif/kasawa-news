import type { StockPost } from "./types";

export const SHORT_SHELF = "short";
export const SHORT_BUFFER = 8;

export type ShortCard = {
  id: string;
  text: string;
  second: string;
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
    second: [
      "A logger in the Peruvian rainforest stopped cutting because a girl was still buckled into an airplane seat on the forest floor.",
      "",
      "He did not see the lightning, or the plane break apart.",
      "",
      "He saw a 17 year old who had been walking a stream for days, because her father had told her water runs toward people.",
      "",
      "Her name was Juliane Koepcke.",
      "",
      "Christmas Eve, 1971. LANSA Flight 508.",
      "",
      "The men who found her had not been looking for a survivor.",
    ].join("\n"),
    gloss: "1971年12月24日、LANSA 508便。フリアーネ・ケプケ、17歳。ペルーの雨林を11日歩いて出た。2回目は見つけた木こりの側。投稿前に日付と便名を確認。",
    points: "2回目は見つけた側。新しい事故にしない。",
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
    second: [
      "The fishermen near Guadeloupe hauled in a raft and found a man who had been counting his water for 76 days.",
      "",
      "They had not watched the boat sink.",
      "",
      "His name was Steven Callahan.",
      "",
      "The boat under him in February 1982 was Napoleon Solo.",
      "",
      "From the deck of the fishing boat, he looked like someone who should already have been gone.",
    ].join("\n"),
    gloss: "1982年2月、スティーブン・キャラハン。船ナポレオン・ソロが大西洋で沈み、救命筏で76日。2回目は拾った漁船の甲板。投稿前に日数と船名を確認。",
    points: "2回目は漁船の側。新しい遭難にしない。",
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
    second: [
      "Simon Yates cut the rope on Siula Grande because the weight on the other end was pulling both of them off the mountain.",
      "",
      "He could not see Joe Simpson anymore.",
      "",
      "It was 1985, in Peru, in a storm.",
      "",
      "Yates went down believing the man on that rope was dead.",
      "",
      "Simpson was in a crevasse, crawling.",
    ].join("\n"),
    gloss: "1985年、ペルーのシウラ・グランデ。ジョー・シンプソン。2回目はロープを切ったサイモン・イェーツの側。投稿前に年と山の名前を確認。",
    points: "2回目は切った側。別の登山にしない。",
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
    second: [
      "The camera was the only other witness in Bluejohn Canyon.",
      "",
      "Aron Ralston talked into it for his family while a boulder held his right arm to the wall.",
      "",
      "Late April 2003. Utah.",
      "",
      "The people who would watch that tape were not in the canyon.",
      "",
      "He was telling them goodbye, and then he started cutting.",
    ].join("\n"),
    gloss: "2003年4月末、ユタ州ブルージョン峡谷。アロン・ラルストン。2回目は家族へ回したカメラの側。投稿前に月と峡谷の名前を確認。",
    points: "2回目はカメラの側。別の事故にしない。",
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
    second: [
      "On the surface near Copiapó, a drill came back up with a note tied to it.",
      "",
      "The men running that drill had spent 17 days not knowing if the mine was a grave.",
      "",
      "The note said all 33 were alive.",
      "",
      "August 5, 2010. The San José mine.",
      "",
      "The people holding the paper were standing in the sun. The men who wrote it were still under the rock.",
    ].join("\n"),
    gloss: "2010年8月5日、コピアポ近郊のサンホセ鉱山。33人。10月13日に69日ぶりに出た。2回目は地上でメモを受け取った側。投稿前に日付と人数を確認。",
    points: "2回目は地上の側。別の鉱山にしない。",
  },
  {
    id: "short-gimli-glider",
    text: [
      "On July 23, 1983, a passenger jet ran out of fuel in midair because the ground crew did the math in pounds on a plane that flew in kilograms.",
      "",
      "The flight was Air Canada 143.",
      "",
      "Both engines died.",
      "",
      "Captain Bob Pearson and first officer Maurice Quintal pointed the silent jet at an old airfield in Gimli, Manitoba.",
      "",
      "That runway was a drag strip that afternoon, with people on it.",
      "",
      "They landed anyway.",
    ].join("\n"),
    second: [
      "The person who made Air Canada 143 into a glider was not in the cockpit.",
      "",
      "On the ground, the fuel figure was worked in pounds.",
      "",
      "The new Boeing 767 measured kilograms.",
      "",
      "July 23, 1983.",
      "",
      "By the time Captain Bob Pearson saw both engines quit, the mistake was already in the tanks, and the runway ahead was full of people racing cars.",
    ].join("\n"),
    gloss: "1983年7月23日、エア・カナダ143便。ポンドとキロの取り違えで燃料切れ。ギムリの旧滑走路に不時着。2回目は給油計算の側。投稿前に日付と便名を確認。",
    points: "2回目は計算した側。別の事故にしない。",
  },
  {
    id: "short-gudlaugur",
    text: [
      "On March 11, 1984, an Icelandic fisherman swam for hours through near-freezing water after his boat went down off the Westman Islands, then walked barefoot across a lava field.",
      "",
      "His name was Guðlaugur Friðþórsson.",
      "",
      "He was the only one of the crew who reached the shore.",
      "",
      "The swim should have killed him.",
      "",
      "He knocked on a door.",
    ].join("\n"),
    second: [
      "The doctors in Iceland were looking at a fisherman who should have been dead from the cold.",
      "",
      "Guðlaugur Friðþórsson had been in the sea off the Westman Islands for hours on March 11, 1984.",
      "",
      "They had not seen the boat go down.",
      "",
      "They saw a man whose body had kept heat the way a seal does, after a swim that empties other people.",
      "",
      "He had also walked barefoot over the lava to reach them.",
    ].join("\n"),
    gloss: "1984年3月11日、ウェストマン諸島沖。漁船員グドゥラウグル・フリズトールソン。低温の海を泳いで上陸し、溶岩を裸足で歩いた。2回目は病院の側。投稿前に日付を確認。",
    points: "2回目は医者の側。別の遭難にしない。",
  },
  {
    id: "short-vesna-vulovic",
    text: [
      "On January 26, 1972, a flight attendant was in the tail of JAT Flight 367 when the plane broke apart over Czechoslovakia.",
      "",
      "Her name was Vesna Vulović.",
      "",
      "She was 22.",
      "",
      "The tail section came down in the snow near Srbská Kamenice.",
      "",
      "She was still in it, and she was alive.",
    ].join("\n"),
    second: [
      "A villager in the snow found an airplane tail and a living woman inside it.",
      "",
      "He had not been on JAT Flight 367.",
      "",
      "January 26, 1972. Near Srbská Kamenice.",
      "",
      "The woman was Vesna Vulović, 22, a flight attendant who had been working the back of the plane.",
      "",
      "The rest of the aircraft was not in that field.",
    ].join("\n"),
    gloss: "1972年1月26日、JAT 367便。客室乗務員ベスナ・ヴロヴィッチ、22歳。チェコスロバキア上空で機体が壊れ、尾部にいて生きていた。2回目は雪の中で尾部を見つけた側。投稿前に日付と便名を確認。",
    points: "2回目は見つけた側。別の墜落にしない。",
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
    text: `${card.text}\n\n———\n\nSecond post. Different eyes. Same story.\n\n${card.second}`,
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
