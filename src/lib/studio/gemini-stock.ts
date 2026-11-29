import { geminiImage, geminiText } from "./gemini";
import { parseGeminiPost } from "./gemini-parse";
import { loadPostSkill } from "./post-skill";
import { appendStock, listStock } from "./stock";
import { saveStockImage } from "./stock-images";
import type { StockPost, StockShot } from "./types";

const TOPICS = [
  "網走の流氷砕氷船。型A。本人は現地に立っていない。",
  "紋別の砕氷船。型A。網走の投稿とは船を変える。",
  "蔵王の樹氷。型A。",
  "層雲峡の氷瀑。型A。",
  "白金青池の冬。型A。混雑と代替の時間帯が取れなければ数字は書かない。",
  "知床の流氷ウォーク。型A。装備と案内の数字が取れなければ本文に入れない。",
  "毎日同じ精度で回る日本の現場を型Bで。新幹線の車内清掃の既出の切り口は使わない。事件は書かない。",
  "冬のコンビニで温かい食べ物。型C。たまごサンドの既出の観察は繰り返さない。",
];

function japanDateLabel(date = new Date()): string {
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(date);
}

function userPrompt(topic: string, recent: string[]): string {
  const openings = recent.length > 0 ? recent.map((line) => `- ${line}`).join("\n") : "- （まだ無い）";
  return [
    `今日は${japanDateLabel()}です。おまかせで1本書いてください。質問はしないでください。`,
    `ネタ: ${topic}`,
    "本人はこの場所に立っていません。行った体の一文は禁止です。",
    "直近の書き出し（繰り返さない）:",
    openings,
    "出力は次のJSONオブジェクト1つだけ。説明文は付けない。",
    '{"templateId":"A","templateName":"保存型","text":"英語本文。1文1行。段落のあいだは空行。","gloss":"日本語の確認。3行以内。","hooks":["書き出し案10個"],"images":[{"brief":"何を写すか（日本語）","prompt":"英語の写真プロンプト。文字・ロゴ・人物の顔は入れない"}],"facts":["確認した事実、または [要確認] と理由"]}',
    "画像は景色・スポットなら3枚、仕組みや食なら1枚。",
    "料金・時間・本数を確認できないときは本文に書かず、facts に [要確認] と書く。",
    "本文にURL、ハッシュタグ、絵文字の多用を入れない。",
  ].join("\n");
}

export async function generateGeminiStockPost(): Promise<StockPost> {
  const skill = loadPostSkill();
  const existing = await listStock();
  const topic = TOPICS[existing.length % TOPICS.length];
  const recent = existing
    .slice(0, 12)
    .map((post) => post.text.split("\n").find((line) => line.trim())?.trim() ?? "")
    .filter(Boolean);

  const drafted = parseGeminiPost(
    await geminiText(
      `${skill.text}\n\n上のスキルに従う。自動実行なので質問で止めず、7章の中身をJSONに入れる。`,
      userPrompt(topic, recent),
    ),
  );

  const id = crypto.randomUUID();
  const started = Date.now();
  const shots: StockShot[] = [];
  for (let index = 0; index < drafted.images.length; index += 1) {
    const image = drafted.images[index];
    if (Date.now() - started > 40_000) {
      shots.push({ brief: image.brief, stored: false });
      continue;
    }
    try {
      const generated = await geminiImage(image.prompt);
      await saveStockImage(id, index, generated.bytes);
      shots.push({ brief: image.brief, stored: true, mime: generated.mime });
    } catch {
      shots.push({ brief: image.brief, stored: false });
    }
  }

  const post: StockPost = {
    id,
    text: drafted.text,
    gloss: drafted.gloss,
    templateId: drafted.templateId,
    templateName: drafted.templateName,
    facts: drafted.facts || undefined,
    hooks: drafted.hooks.length > 0 ? drafted.hooks : undefined,
    shots,
    createdAt: new Date().toISOString(),
    copiedAt: null,
  };
  await appendStock([post]);
  return post;
}
