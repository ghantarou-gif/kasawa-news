import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import type { StockPost } from "./types";

const STORE = "studio-stock";

export type StockLane = "posts" | "hits";

const KEY: Record<StockLane, string> = {
  posts: "posts",
  hits: "hits",
};

const LOCAL_FILE: Record<StockLane, string> = {
  posts: path.join(process.cwd(), ".data", "studio-stock.json"),
  hits: path.join(process.cwd(), ".data", "studio-hits.json"),
};

function onNetlify(): boolean {
  return process.env.NETLIFY === "true";
}

function isStockPost(value: unknown): value is StockPost {
  if (!value || typeof value !== "object") return false;
  const row = value as StockPost;
  return typeof row.id === "string" && typeof row.text === "string";
}

function asShots(value: unknown): StockPost["shots"] {
  if (!Array.isArray(value)) return undefined;
  const shots = value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as { brief?: unknown; stored?: unknown; mime?: unknown };
    if (typeof row.brief !== "string" || !row.brief.trim()) return [];
    return [
      {
        brief: row.brief.trim(),
        stored: row.stored === true,
        mime: typeof row.mime === "string" ? row.mime : undefined,
      },
    ];
  });
  return shots.length > 0 ? shots : undefined;
}

function asHooks(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const hooks = value
    .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
    .map((item) => item.trim())
    .slice(0, 10);
  return hooks.length > 0 ? hooks : undefined;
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
    facts: typeof post.facts === "string" && post.facts.trim() ? post.facts.trim() : undefined,
    hooks: asHooks(post.hooks),
    shots: asShots(post.shots),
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

async function readLocal(lane: StockLane): Promise<StockPost[]> {
  try {
    return asPosts(JSON.parse(await readFile(LOCAL_FILE[lane], "utf8")));
  } catch {
    return [];
  }
}

async function writeLocal(lane: StockLane, posts: StockPost[]): Promise<void> {
  await mkdir(path.dirname(LOCAL_FILE[lane]), { recursive: true });
  await writeFile(LOCAL_FILE[lane], JSON.stringify(posts));
}

async function readLane(lane: StockLane): Promise<StockPost[]> {
  if (!onNetlify()) return readLocal(lane);
  const store = getStore(STORE);
  return asPosts(await store.get(KEY[lane], { type: "json" }));
}

async function writeLane(lane: StockLane, posts: StockPost[]): Promise<void> {
  if (!onNetlify()) {
    await writeLocal(lane, posts);
    return;
  }
  const store = getStore(STORE);
  await store.setJSON(KEY[lane], posts);
}

async function listLane(lane: StockLane): Promise<StockPost[]> {
  return sortStock(await readLane(lane));
}

async function appendLane(lane: StockLane, items: StockPost[]): Promise<StockPost[]> {
  if (items.length === 0) return listLane(lane);
  const posts = await readLane(lane);
  await writeLane(lane, [...items, ...posts]);
  return sortStock([...items, ...posts]);
}

async function markLane(lane: StockLane, id: string): Promise<StockPost | null> {
  const posts = await readLane(lane);
  const index = posts.findIndex((post) => post.id === id);
  if (index < 0) return null;
  if (!posts[index].copiedAt) {
    posts[index] = { ...posts[index], copiedAt: new Date().toISOString() };
    await writeLane(lane, posts);
  }
  return posts[index];
}

export function listStock(): Promise<StockPost[]> {
  return listLane("posts");
}

export function appendStock(items: StockPost[]): Promise<StockPost[]> {
  return appendLane("posts", items);
}

export function markStockCopied(id: string): Promise<StockPost | null> {
  return markLane("posts", id);
}

export function listHits(): Promise<StockPost[]> {
  return listLane("hits");
}

export function appendHits(items: StockPost[]): Promise<StockPost[]> {
  return appendLane("hits", items);
}

export function markHitCopied(id: string): Promise<StockPost | null> {
  return markLane("hits", id);
}

export async function findStockPost(id: string): Promise<StockPost | null> {
  const drafts = await readLane("posts");
  const draft = drafts.find((post) => post.id === id);
  if (draft) return draft;
  const hits = await readLane("hits");
  return hits.find((post) => post.id === id) ?? null;
}
