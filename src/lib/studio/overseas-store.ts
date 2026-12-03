import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";
import {
  emptyOverseasState,
  type OverseasPost,
  type OverseasState,
  type SampleReply,
  type SkippedPost,
} from "./overseas-rules";

const STORE = "overseas-buzz";
const KEY = "posts";
const LOCAL_FILE = path.join(process.cwd(), ".data", "overseas-buzz.json");
const BUNDLED_FILE = path.join(process.cwd(), "data", "overseas-buzz.json");

function onNetlify(): boolean {
  return process.env.NETLIFY === "true";
}

function asRecord(value: unknown): Record<string, unknown> | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  return value as Record<string, unknown>;
}

function asString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function asNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function asReply(value: unknown): SampleReply | null {
  const row = asRecord(value);
  if (!row || typeof row.id !== "string" || typeof row.text !== "string") return null;
  return {
    id: row.id,
    handle: asString(row.handle),
    name: asString(row.name),
    text: row.text,
  };
}

function asPost(value: unknown): OverseasPost | null {
  const row = asRecord(value);
  if (!row || typeof row.id !== "string" || typeof row.text !== "string") return null;
  if (typeof row.url !== "string" || typeof row.handle !== "string") return null;
  const likes = asNumber(row.likes);
  const followers = asNumber(row.followers);
  if (likes == null || followers == null) return null;
  const samples = Array.isArray(row.sampleReplies)
    ? row.sampleReplies.flatMap((item) => {
        const reply = asReply(item);
        return reply ? [reply] : [];
      })
    : [];
  return {
    id: row.id,
    url: row.url,
    handle: row.handle,
    name: asString(row.name),
    followers,
    likes,
    reposts: asNumber(row.reposts) ?? 0,
    replies: asNumber(row.replies) ?? 0,
    impressions: asNumber(row.impressions),
    likesPerFollower: asNumber(row.likesPerFollower),
    text: row.text,
    thumbnailUrl: typeof row.thumbnailUrl === "string" ? row.thumbnailUrl : null,
    englishReplyRatio: asNumber(row.englishReplyRatio) ?? 0,
    replySampleSize: asNumber(row.replySampleSize) ?? 0,
    englishReplyCount: asNumber(row.englishReplyCount) ?? 0,
    sampleReplies: samples,
    postedAt: asString(row.postedAt),
    collectedAt: asString(row.collectedAt),
  };
}

function asSkipped(value: unknown): SkippedPost | null {
  const row = asRecord(value);
  if (!row || typeof row.id !== "string") return null;
  return {
    id: row.id,
    checkedAt: asString(row.checkedAt),
    englishReplyRatio: asNumber(row.englishReplyRatio) ?? 0,
    replySampleSize: asNumber(row.replySampleSize) ?? 0,
  };
}

export function asOverseasState(value: unknown): OverseasState {
  const row = asRecord(value);
  if (!row) return emptyOverseasState();
  return {
    updatedAt: typeof row.updatedAt === "string" ? row.updatedAt : null,
    archiveUntil: typeof row.archiveUntil === "string" ? row.archiveUntil : null,
    posts: Array.isArray(row.posts)
      ? row.posts.flatMap((item) => {
          const post = asPost(item);
          return post ? [post] : [];
        })
      : [],
    skipped: Array.isArray(row.skipped)
      ? row.skipped.flatMap((item) => {
          const skipped = asSkipped(item);
          return skipped ? [skipped] : [];
        })
      : [],
  };
}

async function readLocal(): Promise<OverseasState> {
  try {
    return asOverseasState(JSON.parse(await readFile(LOCAL_FILE, "utf8")));
  } catch {
    return emptyOverseasState();
  }
}

async function writeLocal(state: OverseasState): Promise<void> {
  await mkdir(path.dirname(LOCAL_FILE), { recursive: true });
  await writeFile(LOCAL_FILE, JSON.stringify(state));
}

async function readBundled(): Promise<OverseasState> {
  try {
    return asOverseasState(JSON.parse(await readFile(BUNDLED_FILE, "utf8")));
  } catch {
    return emptyOverseasState();
  }
}

export async function readOverseas(): Promise<OverseasState> {
  const stored = onNetlify()
    ? asOverseasState(await getStore(STORE).get(KEY, { type: "json" }))
    : await readLocal();
  if (stored.posts.length > 0) return stored;
  return readBundled();
}

export async function writeOverseas(state: OverseasState): Promise<void> {
  if (!onNetlify()) {
    await writeLocal(state);
    return;
  }
  const store = getStore(STORE);
  await store.setJSON(KEY, state);
}
