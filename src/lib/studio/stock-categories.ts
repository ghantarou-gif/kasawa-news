import { postCategory, postCopied, UNCATEGORIZED } from "./stock-post";
import type { StockPost } from "./types";

export { UNCATEGORIZED };

export const ALL_CATEGORY = "all";

export const STORY_CATEGORIES = [
  "エンタメ・米国トレンド",
  "日米の絆・感動実話",
  "日本の食ストーリー",
  "日本の文化・仕組み",
  "お笑い日本紹介",
  "すれ違いコメディ",
] as const;

export const SHORT_CATEGORIES = ["引用バズ短文", "Xあるある短文", "季節・日本ネタ短文"] as const;

export const KNOWN_CATEGORIES = [...STORY_CATEGORIES, ...SHORT_CATEGORIES] as const;

export type CategoryGroupId = "story" | "short" | "other";

export type CategoryFolder = {
  id: string;
  label: string;
  group: CategoryGroupId;
  count: number;
  unused: number;
};

const KNOWN = new Set<string>(KNOWN_CATEGORIES);
const STORY = new Set<string>(STORY_CATEGORIES);
const SHORT = new Set<string>(SHORT_CATEGORIES);

export function categoryGroup(category: string): CategoryGroupId {
  if (STORY.has(category)) return "story";
  if (SHORT.has(category)) return "short";
  return "other";
}

export function categoryFolders(posts: StockPost[]): CategoryFolder[] {
  const counts = new Map<string, { count: number; unused: number }>();
  for (const label of KNOWN_CATEGORIES) counts.set(label, { count: 0, unused: 0 });

  for (const post of posts) {
    const label = postCategory(post);
    if (label.includes("投稿スケジュール")) continue;
    const current = counts.get(label) ?? { count: 0, unused: 0 };
    current.count += 1;
    if (!postCopied(post)) current.unused += 1;
    counts.set(label, current);
  }

  const extras = [...counts.keys()]
    .filter((label) => !KNOWN.has(label) && label !== UNCATEGORIZED)
    .sort((a, b) => a.localeCompare(b, "ja"));
  const ordered = [...KNOWN_CATEGORIES, ...extras];
  if ((counts.get(UNCATEGORIZED)?.count ?? 0) > 0) ordered.push(UNCATEGORIZED);

  return ordered.map((label) => {
    const tally = counts.get(label) ?? { count: 0, unused: 0 };
    return {
      id: label,
      label,
      group: label === UNCATEGORIZED ? "other" : categoryGroup(label),
      count: tally.count,
      unused: tally.unused,
    };
  });
}

export function postsInCategory(posts: StockPost[], category: string): StockPost[] {
  if (!category || category === ALL_CATEGORY) return posts;
  return posts.filter((post) => postCategory(post) === category);
}

export function knownCategoryChoices(posts: StockPost[]): string[] {
  const extras = categoryFolders(posts)
    .map((folder) => folder.id)
    .filter((label) => !KNOWN.has(label) && label !== UNCATEGORIZED);
  return [...KNOWN_CATEGORIES, ...extras, UNCATEGORIZED];
}
