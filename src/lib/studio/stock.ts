import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import type { StockPost } from "./types";

const STORE = "studio-stock";
const KEY = "posts";
const LOCAL_FILE = path.join(process.cwd(), ".data", "studio-stock.json");

function onNetlify(): boolean {
  return process.env.NETLIFY === "true";
}

function isStockPost(value: unknown): value is StockPost {
  if (!value || typeof value !== "object") return false;
  const row = value as StockPost;
  return typeof row.id === "string" && typeof row.text === "string";
}

function asPosts(value: unknown): StockPost[] {
  if (!Array.isArray(value)) return [];
  return value.filter(isStockPost).map((post) => ({
    ...post,
    gloss: typeof post.gloss === "string" ? post.gloss : "",
    templateId: post.templateId ?? "",
    templateName: post.templateName ?? "",
    createdAt: post.createdAt ?? new Date(0).toISOString(),
    copiedAt: post.copiedAt ?? null,
    lane: typeof post.lane === "string" ? post.lane : null,
    shelf: typeof post.shelf === "string" ? post.shelf : null,
    genre: typeof post.genre === "string" ? post.genre : null,
    facts: typeof post.facts === "string" ? post.facts : undefined,
    points: typeof post.points === "string" ? post.points : undefined,
    hooks: Array.isArray(post.hooks) ? post.hooks.filter((hook) => typeof hook === "string") : undefined,
    chars: typeof post.chars === "number" ? post.chars : undefined,
    model: typeof post.model === "string" ? post.model : undefined,
    shots: Array.isArray(post.shots) ? post.shots : undefined,
    images: Array.isArray(post.images) ? post.images : undefined,
  }));
}

export function sortStock(posts: StockPost[]): StockPost[] {
  return [...posts].sort((a, b) => {
    const aCopied = a.copiedAt ? 1 : 0;
    const bCopied = b.copiedAt ? 1 : 0;
    if (aCopied !== bCopied) return aCopied - bCopied;
    return b.createdAt.localeCompare(a.createdAt);
  });
}

async function readLocal(): Promise<StockPost[]> {
  try {
    return asPosts(JSON.parse(await readFile(LOCAL_FILE, "utf8")));
  } catch {
    return [];
  }
}

async function writeLocal(posts: StockPost[]): Promise<void> {
  await mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await writeFile(LOCAL_FILE, JSON.stringify(posts));
}

async function readAll(): Promise<StockPost[]> {
  if (!onNetlify()) return readLocal();
  const store = getStore(STORE);
  return asPosts(await store.get(KEY, { type: "json" }));
}

async function writeAll(posts: StockPost[]): Promise<void> {
  if (!onNetlify()) {
    await writeLocal(posts);
    return;
  }
  const store = getStore(STORE);
  await store.setJSON(KEY, posts);
}

export async function listStock(): Promise<StockPost[]> {
  return sortStock(await readAll());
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

const STORY_GENRE_SHELVES = new Set([
  "patriot",
  "bridge",
  "war",
  "object",
  "citizen",
  "older",
  "archive",
  "japan-us",
  "america-war",
  "crossed",
  "civilian-guns",
]);

export function postsForShelf(posts: StockPost[], shelf: string): StockPost[] {
  return posts.filter((post) => {
    if (post.shelf === shelf || post.lane === shelf) return true;
    if (shelf !== "story") return false;
    if (!post.shelf) return post.lane == null || post.lane === "story";
    return STORY_GENRE_SHELVES.has(post.shelf);
  });
}

export async function shelfCounts(): Promise<Record<string, number>> {
  const posts = await listStock();
  const ids = ["story", "modern", "athlete", "exec", "actor", "short", "ask", "culture", "spots", "nyan", "know", "hits"];
  return Object.fromEntries(ids.map((id) => [id, postsForShelf(posts, id).filter((post) => !post.copiedAt).length]));
}

export async function findStockPost(id: string): Promise<StockPost | null> {
  const posts = await readAll();
  return posts.find((post) => post.id === id) ?? null;
}

export async function listHits(): Promise<StockPost[]> {
  return postsForShelf(await listStock(), "hits");
}

export async function appendHits(items: StockPost[]): Promise<StockPost[]> {
  return appendStock(items.map((post) => ({ ...post, shelf: post.shelf ?? "hits", lane: post.lane ?? "hits" })));
}

export async function markHitCopied(id: string): Promise<StockPost | null> {
  return markStockCopied(id);
}

export async function markStockCopied(id: string): Promise<StockPost | null> {
  const posts = await readAll();
  const index = posts.findIndex((post) => post.id === id);
  if (index < 0) return null;
  if (!posts[index].copiedAt) {
    posts[index] = { ...posts[index], copiedAt: new Date().toISOString() };
    await writeAll(posts);
  }
  return posts[index];
}
