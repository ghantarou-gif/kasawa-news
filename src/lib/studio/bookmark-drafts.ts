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
      "I think X's automated moderation blurs harmless visuals with real violations.",
      "They say \"only bad actors get caught.\"",
      "Pictures of costumes, clothes, and drawings were treated as one problem, costing accounts access and payouts.",
      "Someone on the safety side has admitted those calls were wrong.",
      "Blunt bots punish honest makers first.",
      "Hit by a wrongful flag? Ask the review desk to undo it.",
    ].join("\n"),
    "自動モデレーションが無害な画像と本当の違反を混ぜている。審査窓口で取り消しを求める。",
    [
      "Xの自動モデレーションは、無害な画像と本当の規約違反を混同していると思う。",
      "「引っかかるのは悪質なアカウントだけだ」と言う人もいる。",
      "衣装や服、絵の写真までひとまとめに問題扱いされ、アカウントの利用権限や収益が奪われた。",
      "安全を扱う側が、その判定は誤りだったと認めている。",
      "雑なボットは、まじめな作り手から先に罰する。",
      "誤ってフラグを立てられたなら、審査窓口に取り消しを求めよう。",
    ].join("\n"),
    [
      "元の順は「認めた」「戻るかもしれない」「引っかかりすぎ」「具体例」。投稿は自動判定の主張から入り、窓口は最後。",
      "役職名、ジャンル名の列挙、復旧の確率は落とした。衣装・服・絵は、ひとまとめに問題扱いされた、という一点にしている。",
      "「Xが公式に認めた」とは書かない。安全を扱う側が誤りを認めた、までに留める。",
      "構文15。主張、相手の言い訳、見えている事実、短いダメ押し、審査窓口で閉じる。",
    ],
  ),
  draft(
    "bm-quiet",
    "9",
    [
      "X's feed engine rarely goes silent like this.",
      "Anyone tracking X's feed changes has now seen a full week pass with no tweaks.",
      "Going back to late summer, a gap this long had not shown up.",
      "Maybe the live setup hit its ceiling, or maybe a major overhaul is next.",
      "Neither theory comes with proof.",
      "I am not rewriting my posting habits for a guess.",
    ].join("\n"),
    "フィードの更新が、丸一週間止まっている。晩夏まで、これほどの空白はなかった。推測で投稿の癖は変えない。",
    [
      "Xのフィードエンジンがここまで沈黙するのは珍しい。",
      "Xのフィード変更を追っている人たちの間では、何の調整もないまま丸一週間が過ぎたことが確認されている。",
      "晩夏までさかのぼっても、これほど長い空白は一度も見られなかった。",
      "現行の仕組みが上限に達したのか、大きな刷新が次に控えているのか。",
      "どちらの説にも証拠はない。",
      "推測のために自分の投稿習慣を作り直すつもりはない。",
    ].join("\n"),
    [
      "元の順は「報告」「無更新の長さ」「過去の間隔」「大きい仕込みか完成か」。観察を先に置き、二つの可能性は逆順。",
      "7日、4日、8月半ば、公開ノート、ピーク、という語は置いていない。一週間、晩夏、これまでなかった空白、に変えた。",
      "オチの冗談は使わない。証拠がないと言って、推測で投稿の癖は変えない、で閉じる。",
      "構文9。意外な観察、静かな期間、二つの可能性、推測では動かない締め。",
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
