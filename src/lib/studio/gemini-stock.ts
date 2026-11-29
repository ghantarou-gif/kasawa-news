import { geminiImage, geminiText } from "./gemini";
import { type DraftedPost, parseGeminiPost } from "./gemini-parse";
import { likeBarIssues } from "./like-bar";
import { loadPostSkill } from "./post-skill";
import { appendStock, listStock } from "./stock";
import { saveStockImage } from "./stock-images";
import type { StockPost, StockShot } from "./types";

const TOPICS = [
  "何十年も同じ作法を守っている東京の一人。年数と、その人が信じている一つの所作。顔は写さない。型Bの短文。",
  "日本の小さな習慣を、感情の短い一行で始める。次の文で、物の名前と何が起きたかを書く。型B。画像1枚。",
  "分または回数で割れる日本の仕事。全体を二つに分解するところで止める。長文の解説にしない。",
  "一つの食べ物の切り方、温度、秒数。店名は確認できたときだけ。型Bの短文。",
  "一つの動物、駅、道具が町の数字を変えた話。確認できない数字は本文に入れない。",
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
    "ねらいはいいね5万の形です。このアカウントの台帳で5万を超えた投稿は短い一文でした。保存型の行き方案内は書かないでください。",
    "本文は60〜320字。1行目に主張の全部を置く。",
    "年数、分数、金額のどれかを入れる。確認できない数字は本文に入れず、感情の短い一行と具体的な物で書く。",
    "画像はちょうど1枚。カルーセルにしない。",
    "宗教、国籍、移民への呼びかけでは始めない。事件ニュースは書かない。",
    "手本の本文はコピーしない。本人が現地に立った一文は書かない。",
    `ネタ: ${topic}`,
    "直近の書き出し（繰り返さない）:",
    openings,
    "出力は次のJSONオブジェクト1つだけ。説明文は付けない。",
    '{"templateId":"B","templateName":"拡散型","text":"英語本文","gloss":"日本語の確認。3行以内。","hooks":["書き出し案を3個"],"images":[{"brief":"何を写すか（日本語）","prompt":"英語の写真プロンプト。文字・ロゴ・人物の顔は入れない"}],"facts":["確認した事実、または [要確認] と理由"]}',
    "本文にURL、ハッシュタグ、絵文字の多用を入れない。",
  ].join("\n");
}

function barIssues(post: DraftedPost): string[] {
  return likeBarIssues({
    text: post.text,
    templateId: post.templateId,
    imageCount: post.images.length,
  });
}

export async function generateGeminiStockPost(): Promise<StockPost> {
  const skill = loadPostSkill();
  const existing = await listStock();
  const topic = TOPICS[existing.length % TOPICS.length];
  const recent = existing
    .slice(0, 12)
    .map((post) => post.text.split("\n").find((line) => line.trim())?.trim() ?? "")
    .filter(Boolean);

  const instruction = `${skill.text}\n\n上のスキルに従う。自動実行なので質問で止めず、JSONだけ返す。今回のねらいはいいね5万の短文で、型B、画像1枚。`;
  let drafted = parseGeminiPost(await geminiText(instruction, userPrompt(topic, recent)));
  let issues = barIssues(drafted);
  if (issues.length > 0) {
    drafted = parseGeminiPost(
      await geminiText(
        instruction,
        [
          "直前の下書きは、いいね5万の形に届いていません。同じネタで書き直してください。",
          issues.map((issue) => `- ${issue}`).join("\n"),
          "直前の本文:",
          drafted.text,
          userPrompt(topic, recent),
        ].join("\n"),
      ),
    );
    issues = barIssues(drafted);
  }
  if (issues.length > 0) {
    throw new Error(`5万いいねの型に届きません。${issues.join("、")}`);
  }
  drafted = { ...drafted, images: drafted.images.slice(0, 1) };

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
