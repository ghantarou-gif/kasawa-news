import { TANPUKUNOKAMI } from "./tanpukunokami";
import type { StockPost } from "./types";

const AT = "2026-12-03T11:30:00.000Z";

function draft(
  id: string,
  templateId: string,
  text: string,
  gloss: string,
  translation?: string,
  points?: string[],
): StockPost {
  return {
    id,
    text,
    gloss,
    translation,
    points,
    templateId,
    templateName: TANPUKUNOKAMI.templates.find((item) => item.id === templateId)?.name ?? "ポスト",
    createdAt: AT,
    copiedAt: null,
    source: "bookmark",
  };
}

export function overlayBookmarkDrafts(posts: StockPost[]): { posts: StockPost[]; changed: boolean } {
  const bundled = new Map(BOOKMARK_DRAFTS.map((item) => [item.id, item]));
  let changed = false;
  const next = posts.map((post) => {
    const fresh = bundled.get(post.id);
    if (!fresh) return post;
    const same =
      fresh.text === post.text &&
      fresh.gloss === post.gloss &&
      fresh.translation === post.translation &&
      fresh.templateId === post.templateId &&
      JSON.stringify(fresh.points ?? []) === JSON.stringify(post.points ?? []);
    if (same) return post;
    changed = true;
    return { ...fresh, copiedAt: post.copiedAt };
  });
  const known = new Set(next.map((post) => post.id));
  const missing = BOOKMARK_DRAFTS.filter((item) => !known.has(item.id));
  if (missing.length > 0) changed = true;
  return { posts: missing.length > 0 ? [...missing, ...next] : next, changed };
}

export const BOOKMARK_DRAFTS: StockPost[] = [
  draft(
    "bm-filter",
    "15",
    [
      "I think the picture sorter on X has been jumping at shadows.",
      "They say it is only being careful.",
      "What I actually see is a drawing, a fashion still, and a costume photo landing in the same bin.",
      "No threat required. Just a shape the screen did not like.",
      "If an account went dark over an image, the appeal desk is the part that can still switch the light back on.",
    ].join("\n"),
    "画像の仕分けが、絵とファッションと衣装を同じ箱に入れている。脅威がなくてもアカウントは暗くなる。戻すなら異議の窓口。",
    [
      "Xの画像仕分けは、影にまで飛びついていると思う。",
      "慎重にやっているだけだ、と言う。",
      "実際に見えているのは、絵と、ファッションの静止画と、衣装写真が、同じ箱に入ることだ。",
      "脅威は要らない。画面が嫌った形があれば足りる。",
      "画像が原因でアカウントが消えたなら、まだ明かりを戻せる場所は異議の窓口だ。",
    ].join("\n"),
    [
      "元は「誤りを認めた」「異議で戻るかもしれない」「衣装・ファッション・絵が過敏に引っかかる」という順の報告。投稿は結果（同じ箱）から入って、窓口は最後に一度だけ出す。",
      "肩書、復旧の確率、元の三分類の並びは使っていない。絵→静止画→衣装の順も、元の並びとは逆。",
      "自分が見た事件としては書いていない。仕分けの話に留める。",
      "構文15。1文目で主張、相手の言い訳、見えている事実、短いダメ押し、窓口で閉じる。",
    ],
  ),
  draft(
    "bm-quiet",
    "9",
    [
      "I keep a habit of reading the public scoring notes.",
      "This stretch went quiet for a week.",
      "Through the late summer, a gap that long did not appear.",
      "A bigger rewrite may be sitting offstage.",
      "Or the numbers they have now are the ones they mean to keep.",
      "Either way, I am not rearranging the posts I already trust.",
    ].join("\n"),
    "公開されている配点メモが、一週間動いていない。夏の終わりから、これほど長い空白はなかった。大きな書き換えの前か、今の数字を残すつもりか。どちらでも、信じている投稿は組み直さない。",
    [
      "公開されている配点メモを読む癖が、自分にはある。",
      "この区間は、一週間ずっと静かだった。",
      "夏の終わりからこちら、これほど長い空白は出ていない。",
      "もっと大きい書き換えが、舞台袖で待っているのかもしれない。",
      "あるいは、今の数字を残すつもりなのかもしれない。",
      "どちらにしても、すでに信じている投稿の並べ方は変えない。",
    ].join("\n"),
    [
      "元は「更新だと思ったら無更新」「7日」「8月半ば以降は4日以上空いたことがない」「大きい仕込みか、完成か」というオチの形。数字と月名と、そのオチの文は置いていない。",
      "一週間、夏の終わり、舞台袖、は長さと時期と様子だけを別の言葉にした。",
      "締めは元の二択をなぞらず、自分の投稿は動かさない、に変えた。",
      "構文9。豆知識の「へえ」で入り、予想で投稿を組み替えない、で終える。",
    ],
  ),
  draft(
    "bm-flood",
    "7",
    [
      "Los Angeles is in a historic flood.",
      "I do not have a joke for that.",
      "If you are in the city, leave the timeline and get to higher ground.",
      "The clever lines can wait until the water drops.",
    ].join("\n"),
    "ロサンゼルスは歴史的な洪水。冗談にせず、高い場所へ移動する、という短い注意。",
  ),
  draft(
    "bm-score",
    "15",
    [
      "I think the scoreboard moved more than the posts did.",
      "They say reach is a mystery.",
      "The answer is pretty simple.",
      "Because recent changes kept paying for the minutes a reader stays, and kept revising what a shared link is worth.",
      "I would rather write something a reader stays with than chase the setting that flipped.",
    ].join("\n"),
    "表示の点数は、読者が留まった時間を厚くし、リンクの価値を何度か書き換えた。設定追いより、留まる文章。",
  ),
  draft(
    "bm-dots",
    "10",
    [
      "People keep asking what is traveling on the timeline.",
      "Not the essay.",
      "A single question, then the answers drawn as dots, so the disagreement is the picture.",
      "Would you use that when you already know the ending?",
    ].join("\n"),
    "質問して、答えの散らばりを点で見せる型が伸びている。結論が先にあるときは使わない。",
  ),
  draft(
    "bm-record",
    "15",
    [
      "I think a government erasing women has been filed under distant weather.",
      "They say it is far away, so it can wait.",
      "The answer is pretty simple.",
      "Because school, work, and a public voice were already closed, and now the name on the record is going too.",
      "That is not a custom. That is a deletion.",
    ].join("\n"),
    "学校も仕事も公の声も閉じた上で、記録上の名前まで消す。遠い天気として流さない。",
  ),
];
