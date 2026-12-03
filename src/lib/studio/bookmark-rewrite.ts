/**
 * Bookmarks are read outside this app (there is no X webhook).
 * A draft may enter stock only when it passes these rules.
 * Do not store the original post, its URL, or its author here.
 */

export const BOOKMARK_BATCH = 2;

export const BOOKMARK_STOCK_RULES = [
  "Each pass stocks at most 2 bookmarks.",
  "Write the pass with Gemini 4 Neon high. Gemini 4 Carbon cannot be launched here.",
  "Write a new English post in the tanpukunokami templates.",
  "Keep only the underlying claim. Do not reuse a 4-word run from the bookmark.",
  "Do not keep the bookmark's sentence order, bullet order, joke, or closing punch.",
  "Do not invent facts, numbers, names, or what a video showed.",
  "Do not write the author's personal story as if it happened to tanpukunokami.",
  "Skip the account's own posts, greetings, ads, and posts that are only a title plus a link.",
  "translation is the Japanese of the finished English post, not of the bookmark.",
  "points are Japanese notes on what changed so the post does not read as a copy.",
  "gloss is Japanese, at most 3 lines, and does not quote the bookmark.",
].join("\n");

export function wordRuns(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/https?:\/\/\S+/g, " ")
    .replace(/[^a-z0-9\s']/g, " ")
    .split(/\s+/)
    .filter((word) => word.length > 1);
}

export function sharedRun(source: string, draft: string, size = 4): string | null {
  const left = wordRuns(source);
  const right = wordRuns(draft);
  const seen = new Set<string>();
  for (let index = 0; index <= right.length - size; index += 1) {
    seen.add(right.slice(index, index + size).join(" "));
  }
  for (let index = 0; index <= left.length - size; index += 1) {
    const gram = left.slice(index, index + size).join(" ");
    if (seen.has(gram)) return gram;
  }
  return null;
}
