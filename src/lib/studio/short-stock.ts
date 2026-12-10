import type { StockPost } from "./types";

export const SHORT_SHELF = "short";
export const SHORT_BUFFER = 16;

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
  {
    id: "short-hudson",
    text: [
      "On January 15, 2009, a passenger jet hit a flock of geese over New York and landed on the Hudson River.",
      "",
      "The flight was US Airways 1549.",
      "",
      "Captain Chesley Sullenberger had both engines die just after takeoff.",
      "",
      "He put the plane down on the water between the ferries.",
      "",
      "Everyone on board got off the wings.",
    ].join("\n"),
    second: [
      "A ferry captain on the Hudson looked up and saw a passenger jet coming down onto his river.",
      "",
      "He had not been in the cockpit of US Airways 1549.",
      "",
      "January 15, 2009.",
      "",
      "The people he pulled in were standing on the wings, in the winter water, while Captain Chesley Sullenberger was still walking the cabin.",
    ].join("\n"),
    gloss: "2009年1月15日、USエアウェイズ1549便。ニューヨーク、ハドソン川。サリー機長。2回目は川にいたフェリーの側。投稿前に日付と便名を確認。",
    points: "2回目はフェリーの側。別の不時着にしない。",
  },
  {
    id: "short-shackleton",
    text: [
      "In 1915 the ship Endurance was crushed in Antarctic ice, and Ernest Shackleton still got every man home.",
      "",
      "The crew had been drifting on the ice since the ship went down.",
      "",
      "In April 1916 he took five men in a small boat, the James Caird, across the Southern Ocean to South Georgia.",
      "",
      "The rest stayed behind on Elephant Island.",
    ].join("\n"),
    second: [
      "The men on Elephant Island did not see the boat come back until it was already in the bay.",
      "",
      "They had watched Shackleton leave in the James Caird in April 1916.",
      "",
      "They stayed on the beach with the upturned boats for shelter.",
      "",
      "The ship Endurance was already gone under the ice.",
      "",
      "From that beach, the famous crossing was just a small boat that might never return.",
    ].join("\n"),
    gloss: "1915年、エンデュアランス号が南極の氷で潰れた。1916年4月、シャクルトンがジェームズ・ケアード号でサウスジョージアへ。2回目はエレファント島で待っていた側。投稿前に年と島の名前を確認。",
    points: "2回目は島で待った側。別の探検にしない。",
  },
  {
    id: "short-beck-weathers",
    text: [
      "On May 11, 1996, a climber who had been left for dead on Everest stood up and walked back into camp.",
      "",
      "His name was Beck Weathers.",
      "",
      "A storm had pinned the mountain the day before.",
      "",
      "He had been unconscious in the snow, and the people who found him had gone on.",
      "",
      "He walked in anyway.",
    ].join("\n"),
    second: [
      "In the tent at camp, Beck Weathers was already counted among the dead.",
      "",
      "May 11, 1996. Everest.",
      "",
      "Then a man came out of the storm on his own feet.",
      "",
      "The people who saw him walk in had not been beside him on the ridge.",
      "",
      "They had written him off, and he was standing there.",
    ].join("\n"),
    gloss: "1996年5月11日、エベレスト。ベック・ウェザーズ。前日の嵐で死んだと思われ、歩いてキャンプに戻った。2回目はキャンプで死者に数えていた側。投稿前に日付を確認。",
    points: "2回目はキャンプの側。別の遭難にしない。",
  },
  {
    id: "short-baby-jessica",
    text: [
      "On October 14, 1987, an 18 month old girl in Midland, Texas, fell into a narrow well in her aunt's backyard.",
      "",
      "Her name was Jessica McClure.",
      "",
      "She was under the ground for 58 hours.",
      "",
      "Rescuers could hear her, and they could not reach her through the hole she had fallen into.",
      "",
      "They dug a parallel shaft and pulled her out on October 16.",
    ].join("\n"),
    second: [
      "The rescuers in Midland could hear a baby and could not fit down the hole she was in.",
      "",
      "Jessica McClure was 18 months old.",
      "",
      "October 14, 1987.",
      "",
      "They drilled a second shaft beside the well and cut across to her.",
      "",
      "From down in that shaft, the story was not a fall. It was 58 hours of digging toward a voice.",
    ].join("\n"),
    gloss: "1987年10月14日、テキサス州ミッドランド。ジェシカ・マクルア、1歳半。井戸に落ち、58時間後の16日に救出。2回目は横穴を掘った側。投稿前に日付と時間を確認。",
    points: "2回目は掘った側。別の事故にしない。",
  },
  {
    id: "short-quecreek",
    text: [
      "On July 24, 2002, nine coal miners in Somerset County, Pennsylvania, were trapped when water broke into the Quecreek mine.",
      "",
      "They were on an ordinary shift.",
      "",
      "They tied themselves together so the water would not take one of them under.",
      "",
      "A drill from the surface reached them, and all nine came out on July 28.",
    ].join("\n"),
    second: [
      "Above the Quecreek mine, the drill crew did not know if the nine men were still above the water.",
      "",
      "July 24, 2002. Somerset County, Pennsylvania.",
      "",
      "The miners had tied themselves together in the dark.",
      "",
      "When the bit broke through, the men on the surface were listening for a hammer on the steel.",
      "",
      "All nine came out on July 28.",
    ].join("\n"),
    gloss: "2002年7月24日、ペンシルベニア州サマセット郡、クエクリーク炭鉱。9人。28日に全員出た。2回目は地上のドリルの側。投稿前に日付と人数を確認。",
    points: "2回目は地上の側。別の炭鉱にしない。",
  },
  {
    id: "short-yossi-ghinsberg",
    text: [
      "In 1981, a backpacker in Bolivia was separated from his raft and spent three weeks alone in the Amazon.",
      "",
      "His name was Yossi Ghinsberg.",
      "",
      "The river was the Tuichi.",
      "",
      "He walked with a rotting foot, ate what he could find, and slept in the mud.",
      "",
      "A friend came back up the river and found him.",
    ].join("\n"),
    second: [
      "Kevin Gale went back up the Tuichi River to look for a friend the jungle had already swallowed.",
      "",
      "He had made it out of Bolivia in 1981.",
      "",
      "Yossi Ghinsberg had not.",
      "",
      "From the boat, the search was a riverbank of mud and noise.",
      "",
      "Ghinsberg was still in there, walking on a bad foot.",
    ].join("\n"),
    gloss: "1981年、ボリビアのツイチ川。ヨッシ・ギンスバーグが筏からはぐれ、約3週間ひとりでいた。2回目は探しに戻ったケビン・ゲイルの側。投稿前に年と川の名前を確認。",
    points: "2回目は探しに戻った側。別の遭難にしない。",
  },
  {
    id: "short-maersk-alabama",
    text: [
      "In April 2009, pirates took the captain of the container ship Maersk Alabama into a lifeboat off Somalia.",
      "",
      "His name was Richard Phillips.",
      "",
      "The crew had already taken their ship back.",
      "",
      "He was alone in the lifeboat with the men who still had guns.",
      "",
      "The Navy took the lifeboat back on April 12.",
    ].join("\n"),
    second: [
      "The crew of the Maersk Alabama were back in control of their own ship, and their captain was not on it.",
      "",
      "Richard Phillips was in a lifeboat with the pirates.",
      "",
      "April 2009. Off Somalia.",
      "",
      "From the deck of the ship they had just retaken, the story was a small boat getting farther away.",
      "",
      "The Navy ended it on April 12.",
    ].join("\n"),
    gloss: "2009年4月、ソマリア沖のコンテナ船マースク・アラバマ。リチャード・フィリップス船長が救命艇に連れ去られた。12日に海軍が取り戻した。2回目は船を取り戻した乗組員の側。投稿前に日付を確認。",
    points: "2回目は船の側。別の劫持にしない。",
  },
  {
    id: "short-andes-rugby",
    text: [
      "On October 13, 1972, a plane carrying a Uruguayan rugby team went down in the Andes.",
      "",
      "The flight was Uruguayan Air Force 571.",
      "",
      "The survivors lived in the broken fuselage.",
      "",
      "In December, Nando Parrado and Roberto Canessa walked out of the mountains for help.",
      "",
      "The rest were still in the snow when the helicopters came on December 22.",
    ].join("\n"),
    second: [
      "A farmer on the far side of the Andes saw two men come down out of the snow who should not have been alive.",
      "",
      "They were Nando Parrado and Roberto Canessa.",
      "",
      "Their plane, Uruguayan Air Force 571, had gone down on October 13, 1972.",
      "",
      "The farmer had not been in the fuselage.",
      "",
      "The people still waiting in that wreck were rescued on December 22.",
    ].join("\n"),
    gloss: "1972年10月13日、ウルグアイ空軍571便。ラグビーチームがアンデスに墜落。12月、パラードとカネッサが歩いて出て、22日に残りの生存者が救出された。2回目は麓で二人を見た側。投稿前に日付を確認。",
    points: "2回目は麓の側。別の墜落にしない。",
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
