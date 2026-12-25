import { postCopied } from "./stock-post";
import type { StockPost } from "./types";

export const ARCHIVE_SHELF = "archive";
export const ALL_SHELF = "all";

export const storyLanes = [
  { id: "story", label: "物語" },
  { id: "modern", label: "現代" },
  { id: "nfl", label: "NFL" },
  { id: "executive", label: "経営者" },
  { id: "actor", label: "俳優" },
  { id: "anecdote", label: "短い実話" },
  { id: "reply", label: "返信" },
  { id: "culture", label: "文化" },
  { id: "spot", label: "スポット" },
  { id: "nyanchu", label: "NyanChu" },
  { id: "knowledge", label: "知識" },
  { id: "viral", label: "5万いいね" },
  { id: "bookmark", label: "ブックマーク" },
  { id: "video", label: "動画" },
] as const;

export type StoryLaneId = (typeof storyLanes)[number]["id"];

export const storyShelves = [
  {
    id: "patriot",
    label: "愛国保守",
    note: "22時と18時に2本。1本につき2回書く。",
  },
  { id: "japan-us", label: "日米の感動", note: "未使用が上です。コピーすると済が付きます。" },
  { id: "america-war", label: "アメリカの戦争", note: "未使用が上です。コピーすると済が付きます。" },
  { id: "crossed", label: "海を越えた物", note: "未使用が上です。コピーすると済が付きます。" },
  { id: "civilian-guns", label: "一般市民の銃", note: "未使用が上です。コピーすると済が付きます。" },
] as const;

export type StoryShelfId = (typeof storyShelves)[number]["id"];

const SOURCE_LANES = new Set<StoryLaneId>(["reply", "viral"]);
const AGENT_LANES = new Set<StoryLaneId>(["bookmark", "video"]);

const AGENT_NOTES: Partial<Record<StoryLaneId, string>> = {
  bookmark: "書き直した英語を新しい順に置きます。コピーすると済が付きます。",
  video: "推奨の日付・時刻の順です。Xの動画は引用リンクから開き、元ファイルの保存は外部素材だけです。コピーすると済が付きます。",
};

export function isLaneId(value: string): value is StoryLaneId {
  return storyLanes.some((lane) => lane.id === value);
}

export function isStoryShelf(value: string): value is StoryShelfId {
  return storyShelves.some((shelf) => shelf.id === value);
}

export function laneOf(post: Pick<StockPost, "lane">): StoryLaneId {
  return post.lane && isLaneId(post.lane) ? post.lane : "story";
}

export function isArchivePost(post: Pick<StockPost, "shelf" | "lane">): boolean {
  if (post.shelf === ARCHIVE_SHELF) return true;
  return !post.shelf;
}

export function postsInLane(posts: StockPost[], laneId: StoryLaneId): StockPost[] {
  return posts.filter((post) => laneOf(post) === laneId);
}

export function postsOnShelf(posts: StockPost[], laneId: StoryLaneId, shelfId: string): StockPost[] {
  const lanePosts = postsInLane(posts, laneId);
  if (shelfId === ALL_SHELF) return lanePosts.filter((post) => !isArchivePost(post));
  if (shelfId === ARCHIVE_SHELF) return lanePosts.filter((post) => isArchivePost(post));
  return lanePosts.filter((post) => post.shelf === shelfId);
}

export function laneCount(posts: StockPost[], laneId: StoryLaneId): number {
  return postsInLane(posts, laneId).filter((post) => !isArchivePost(post)).length;
}

export type StockUse = "unused" | "done" | "all";

export function filterByUse(posts: StockPost[], use: StockUse): StockPost[] {
  if (use === "unused") return posts.filter((post) => !postCopied(post));
  if (use === "done") return posts.filter((post) => postCopied(post));
  return posts;
}

export function placementFor(laneId: StoryLaneId, shelfId: string): { lane: StoryLaneId; shelf: string } {
  if (shelfId === ARCHIVE_SHELF) return { lane: laneId, shelf: ARCHIVE_SHELF };
  if (shelfId === ALL_SHELF) return { lane: laneId, shelf: laneId };
  return { lane: laneId, shelf: shelfId };
}

export function resolveGenre(genre: string | undefined): { lane: StoryLaneId; shelf: string } {
  if (genre && isStoryShelf(genre)) return { lane: "story", shelf: genre };
  if (genre === ARCHIVE_SHELF) return { lane: "story", shelf: ARCHIVE_SHELF };
  if (genre && isLaneId(genre)) {
    return { lane: genre, shelf: genre === "story" ? "patriot" : ALL_SHELF };
  }
  return { lane: "story", shelf: "patriot" };
}

export function shelfChoices(laneId: StoryLaneId): { id: string; label: string }[] {
  const archive = { id: ARCHIVE_SHELF, label: "これまでの在庫" };
  if (laneId === "story") {
    return [{ id: ALL_SHELF, label: "すべて" }, ...storyShelves.map((shelf) => ({ id: shelf.id, label: shelf.label })), archive];
  }
  if (SOURCE_LANES.has(laneId)) return [{ id: ALL_SHELF, label: "すべて" }];
  return [{ id: ALL_SHELF, label: "すべて" }, archive];
}

export function shelfTitle(laneId: StoryLaneId, shelfId: string): string {
  if (laneId === "story" && isStoryShelf(shelfId)) {
    return storyShelves.find((shelf) => shelf.id === shelfId)?.label ?? "物語";
  }
  if (shelfId === ARCHIVE_SHELF) return "これまでの在庫";
  return storyLanes.find((lane) => lane.id === laneId)?.label ?? "在庫";
}

export function shelfNote(laneId: StoryLaneId, shelfId: string): string {
  if (laneId === "story" && isStoryShelf(shelfId)) {
    return storyShelves.find((shelf) => shelf.id === shelfId)?.note ?? "";
  }
  if (SOURCE_LANES.has(laneId)) return "日本語の投稿で、返信が英語中心のものを集めます。";
  if (AGENT_NOTES[laneId]) return AGENT_NOTES[laneId] ?? "";
  return "この棚に下書きを置きます。コピーすると済が付きます。";
}

export function isSourceLane(laneId: StoryLaneId): boolean {
  return SOURCE_LANES.has(laneId);
}

/** Shelves filled by the external ingest endpoint, not the on-page draft box. */
export function isAgentLane(laneId: StoryLaneId): boolean {
  return AGENT_LANES.has(laneId);
}
