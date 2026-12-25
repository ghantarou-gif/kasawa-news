import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import { normalizeStockPosts } from "./stock-post";
import type { StockPost, StockRegion } from "./types";

const STORE = "studio-stock";
const KEY_V2 = "posts-v2";
const KEY_V1 = "posts";
const KEY_VIDEO = "posts-video";
const LOCAL_FILE = path.join(process.cwd(), ".data", "studio-stock.json");
const LOCAL_FILE_V2 = path.join(process.cwd(), ".data", "studio-stock-v2.json");
const LOCAL_FILE_VIDEO = path.join(process.cwd(), ".data", "posts-video.json");

function onNetlify(): boolean {
  return process.env.NETLIFY === "true";
}

function stockFileOverride(): string {
  if (onNetlify()) return "";
  return process.env.STUDIO_STOCK_FILE?.trim() ?? "";
}

function optString(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function optNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function optRegion(value: unknown): StockRegion | null {
  return value === "海外" || value === "日本" ? value : null;
}

function isVideoPost(post: Pick<StockPost, "lane" | "shelf">): boolean {
  return post.lane === "video" || post.shelf === "video";
}

function mergeStock(main: StockPost[], video: StockPost[] | null): StockPost[] {
  if (!video) return main;
  const byId = new Map<string, StockPost>();
  for (const post of main) byId.set(post.id, post);
  for (const post of video) byId.set(post.id, post);
  return [...byId.values()];
}

function optHooks(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const hooks = value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
  return hooks.length > 0 ? hooks : undefined;
}

function asPosts(value: unknown): StockPost[] {
  return normalizeStockPosts(value).map((post) => ({
    ...post,
    hooks: optHooks(post.hooks),
    sourceUrl: optString(post.sourceUrl),
    sourceHandle: optString(post.sourceHandle),
    sourceId: optString(post.sourceId),
    imageUrl: optString(post.imageUrl),
    videoUrl: optString(post.videoUrl),
    videoPoster: optString(post.videoPoster),
    durationSec: optNumber(post.durationSec),
    credit: optString(post.credit),
    likes: optNumber(post.likes),
    likesPerHour: optNumber(post.likesPerHour),
    region: optRegion(post.region) ?? optString(post.region),
    embedUrl: optString(post.embedUrl),
    quoteUrl: optString(post.quoteUrl),
  }));
}

function postsFromBlob(value: unknown): unknown {
  if (Array.isArray(value)) return value;
  if (value && typeof value === "object" && Array.isArray((value as { posts?: unknown }).posts)) {
    return (value as { posts: unknown[] }).posts;
  }
  return [];
}

export function sortStock(posts: StockPost[]): StockPost[] {
  return [...posts].sort((a, b) => {
    const aCopied = a.copiedAt ? 1 : 0;
    const bCopied = b.copiedAt ? 1 : 0;
    if (aCopied !== bCopied) return aCopied - bCopied;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

async function readLocalFile(file: string): Promise<StockPost[] | null> {
  try {
    return asPosts(postsFromBlob(JSON.parse(await readFile(/*turbopackIgnore: true*/ file, "utf8"))));
  } catch {
    return null;
  }
}

async function readLocalVideo(): Promise<StockPost[] | null> {
  return readLocalFile(LOCAL_FILE_VIDEO);
}

async function readLocal(): Promise<StockPost[]> {
  const override = stockFileOverride();
  if (override) return (await readLocalFile(override)) ?? [];
  const v2 = await readLocalFile(LOCAL_FILE_V2);
  const main = v2 ?? (await readLocalFile(LOCAL_FILE)) ?? [];
  return mergeStock(main, await readLocalVideo());
}

async function writeLocal(posts: StockPost[]): Promise<void> {
  const override = stockFileOverride();
  if (override) {
    await mkdir(/*turbopackIgnore: true*/ path.dirname(override), { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ override, JSON.stringify(posts));
    return;
  }
  const videoShelf = await readLocalVideo();
  const v2 = await readLocalFile(LOCAL_FILE_V2);
  const target = v2 ? LOCAL_FILE_V2 : LOCAL_FILE;
  await mkdir(path.dirname(target), { recursive: true });
  if (!videoShelf) {
    await writeFile(target, JSON.stringify(posts));
    return;
  }
  await writeFile(LOCAL_FILE_VIDEO, JSON.stringify(posts.filter(isVideoPost)));
  await writeFile(target, JSON.stringify(posts.filter((post) => !isVideoPost(post))));
}

async function activeBlobKey(): Promise<typeof KEY_V2 | typeof KEY_V1> {
  const store = getStore(STORE);
  const v2 = await store.get(KEY_V2, { type: "json" });
  if (v2 != null) return KEY_V2;
  return KEY_V1;
}

async function readBlobVideo(): Promise<StockPost[] | null> {
  const store = getStore(STORE);
  const video = await store.get(KEY_VIDEO, { type: "json" });
  if (video == null) return null;
  return asPosts(postsFromBlob(video));
}

async function readAll(): Promise<StockPost[]> {
  if (!onNetlify()) return readLocal();
  const store = getStore(STORE);
  const key = await activeBlobKey();
  const main = asPosts(postsFromBlob(await store.get(key, { type: "json" })));
  return mergeStock(main, await readBlobVideo());
}

async function writeAll(posts: StockPost[]): Promise<void> {
  if (!onNetlify()) {
    await writeLocal(posts);
    return;
  }
  const store = getStore(STORE);
  const key = await activeBlobKey();
  const videoShelf = await readBlobVideo();
  if (!videoShelf) {
    await store.setJSON(key, posts);
    return;
  }
  await store.setJSON(KEY_VIDEO, posts.filter(isVideoPost));
  await store.setJSON(
    key,
    posts.filter((post) => !isVideoPost(post)),
  );
}

export async function listStock(): Promise<StockPost[]> {
  return sortStock(await readAll());
}

export async function readStock(): Promise<StockPost[]> {
  return readAll();
}

export async function saveStock(posts: StockPost[]): Promise<StockPost[]> {
  await writeAll(posts);
  return sortStock(posts);
}

export async function appendStock(items: StockPost[]): Promise<StockPost[]> {
  if (items.length === 0) return listStock();
  const posts = await readAll();
  await writeAll([...items, ...posts]);
  return sortStock([...items, ...posts]);
}

export async function placeStock(input: {
  text: string;
  gloss?: string;
  lane: string;
  shelf: string | null;
}): Promise<StockPost> {
  const text = input.text.trim();
  if (!text) throw new Error("本文が空です。");
  const post: StockPost = {
    id: crypto.randomUUID(),
    text,
    gloss: input.gloss?.trim() ?? "",
    templateId: "",
    templateName: "",
    createdAt: new Date().toISOString(),
    copiedAt: null,
    lane: input.lane,
    shelf: input.shelf,
  };
  await appendStock([post]);
  return post;
}

export async function markStockCopied(id: string): Promise<StockPost | null> {
  const posts = await readAll();
  const index = posts.findIndex((post) => post.id === id);
  if (index < 0) return null;
  if (!posts[index].copiedAt) {
    posts[index] = {
      ...posts[index],
      copiedAt: new Date().toISOString(),
      status: "copied",
    };
    await writeAll(posts);
  }
  return posts[index];
}

export async function setStockCategory(id: string, category: string): Promise<StockPost | null> {
  return updateStockPost(id, { category });
}

export async function updateStockPost(
  id: string,
  patch: { category?: string; shelf?: string | null; isTrend?: boolean; isTrendSchedule?: boolean },
): Promise<StockPost | null> {
  const posts = await readAll();
  const index = posts.findIndex((post) => post.id === id);
  if (index < 0) return null;
  const current = posts[index];
  const next: StockPost = { ...current };
  if (typeof patch.category === "string") next.category = patch.category.trim() || undefined;
  if (patch.shelf !== undefined) next.shelf = patch.shelf;
  if (typeof patch.isTrend === "boolean") next.isTrend = patch.isTrend;
  if (typeof patch.isTrendSchedule === "boolean") next.isTrendSchedule = patch.isTrendSchedule;
  posts[index] = next;
  await writeAll(posts);
  return posts[index];
}
