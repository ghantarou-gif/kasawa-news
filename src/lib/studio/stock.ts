import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import type { StockPost, StockRegion } from "./types";

const STORE = "studio-stock";
const KEY = "posts";
const LOCAL_FILE = path.join(process.cwd(), ".data", "studio-stock.json");

function onNetlify(): boolean {
  return process.env.NETLIFY === "true";
}

function stockFileOverride(): string {
  if (onNetlify()) return "";
  return process.env.STUDIO_STOCK_FILE?.trim() ?? "";
}

function isStockPost(value: unknown): value is StockPost {
  if (!value || typeof value !== "object") return false;
  const row = value as StockPost;
  return typeof row.id === "string" && typeof row.text === "string";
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

function optHooks(value: unknown): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const hooks = value.filter((item): item is string => typeof item === "string" && item.trim().length > 0);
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
    lane: typeof post.lane === "string" ? post.lane : null,
    shelf: typeof post.shelf === "string" ? post.shelf : null,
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
    region: optRegion(post.region),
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
    const override = stockFileOverride();
    const raw = override
      ? await readFile(/*turbopackIgnore: true*/ override, "utf8")
      : await readFile(LOCAL_FILE, "utf8");
    return asPosts(JSON.parse(raw));
  } catch {
    return [];
  }
}

async function writeLocal(posts: StockPost[]): Promise<void> {
  const override = stockFileOverride();
  const body = JSON.stringify(posts);
  if (override) {
    await mkdir(/*turbopackIgnore: true*/ path.dirname(override), { recursive: true });
    await writeFile(/*turbopackIgnore: true*/ override, body);
    return;
  }
  await mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await writeFile(LOCAL_FILE, body);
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
    posts[index] = { ...posts[index], copiedAt: new Date().toISOString() };
    await writeAll(posts);
  }
  return posts[index];
}
