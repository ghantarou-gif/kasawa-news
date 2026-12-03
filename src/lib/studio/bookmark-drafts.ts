import { TANPUKUNOKAMI } from "./tanpukunokami";
import type { StockPost } from "./types";

const AT = "2026-12-03T11:30:00.000Z";

function draft(id: string, templateId: string, text: string, gloss: string): StockPost {
  return {
    id,
    text,
    gloss,
    templateId,
    templateName: TANPUKUNOKAMI.templates.find((item) => item.id === templateId)?.name ?? "ポスト",
    createdAt: AT,
    copiedAt: null,
    source: "bookmark",
  };
}

export const BOOKMARK_DRAFTS: StockPost[] = [
  draft(
    "bm-filter",
    "15",
    [
      "I think X has been treating harmless pictures like an emergency.",
      "They say the system is only being careful.",
      "The answer is pretty simple.",
      "Because a drawing, a fashion still, and a costume photo got swept up together.",
      "If the account went quiet, the appeal is the door that can still open.",
    ].join("\n"),
    "自動判定が、絵や衣装の写真まで緊急扱いしている、という話。止まったアカウントには異議の窓口が残る。",
  ),
  draft(
    "bm-quiet",
    "15",
    [
      "I think a quiet algorithm is its own kind of news.",
      "They say no update means nothing changed.",
      "The answer is pretty simple.",
      "Because a pause this long did not happen through the late summer, so either a larger change is being held or the current scoring is the one they trust.",
      "I am not rebuilding my posts around a guess.",
    ].join("\n"),
    "配点の更新がしばらく止まっている。大きな変更の前か、今の配点を信じているか。予想で投稿は組み直さない。",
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
