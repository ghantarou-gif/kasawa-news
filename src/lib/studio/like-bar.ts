export type LikeBarInput = {
  text: string;
  templateId: string;
  imageCount: number;
};

const BROCHURE =
  /hidden gem|nestled|breathtaking|stunning|picturesque|must-visit|bucket list|japan is the best|this is why japan is special|the world should learn from japan/i;
const GROUP_ADDRESS = /^(dear|to)\s+(muslims|christians|jews|immigrants|foreigners|everyone)\b/i;

function sentences(text: string): string[] {
  return text
    .split(/(?<=[.!?])\s+/)
    .map((part) => part.trim())
    .filter(Boolean);
}

/** Posts that cleared 50,000 likes on this account were short. Long guides were not. */
export function likeBarIssues(input: LikeBarInput): string[] {
  const text = input.text.trim();
  const issues: string[] = [];
  const first = text.split("\n").find((line) => line.trim())?.trim() ?? "";
  const hasMeasure = /\d|\b(years?|minutes?|seconds?|yen|dollars?)\b/i.test(text);
  const emotionFirst = first.length > 0 && first.length <= 80 && sentences(text).length >= 2;

  if (text.length < 60) issues.push("本文が短すぎる");
  if (text.length > 320) issues.push("本文が320字を超えている");
  if (input.templateId === "A") issues.push("保存型の案内になっている");
  if (GROUP_ADDRESS.test(first)) issues.push("集団への呼びかけで始めている");
  if (BROCHURE.test(text)) issues.push("パンフレット調の言い回しがある");
  if (/https?:\/\//i.test(text)) issues.push("本文にリンクがある");
  if (!hasMeasure && !emotionFirst) issues.push("年数・分数などの尺度か、短い感情の一行目がない");
  if (input.imageCount !== 1) issues.push("画像は1枚にする");
  return issues;
}
