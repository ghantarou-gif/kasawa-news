import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore } from "@netlify/blobs";

const STORE = "studio-stock-images";
const LOCAL_DIR = path.join(process.cwd(), ".data", "studio-images");
const POST_ID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function onNetlify(): boolean {
  return process.env.NETLIFY === "true";
}

export function stockImageKey(postId: string, index: number): string {
  if (!POST_ID.test(postId) || !Number.isInteger(index) || index < 0 || index > 2) {
    throw new Error("Invalid image key.");
  }
  return `${postId}/${index}`;
}

export async function saveStockImage(postId: string, index: number, bytes: Buffer): Promise<void> {
  const key = stockImageKey(postId, index);
  if (bytes.length === 0 || bytes.length > 8_000_000) {
    throw new Error("Image is empty or too large.");
  }
  if (!onNetlify()) {
    const file = path.join(LOCAL_DIR, key);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(file, bytes);
    return;
  }
  const store = getStore(STORE);
  await store.set(key, Uint8Array.from(bytes).buffer);
}

export async function readStockImage(postId: string, index: number): Promise<Buffer | null> {
  const key = stockImageKey(postId, index);
  if (!onNetlify()) {
    try {
      return await readFile(path.join(LOCAL_DIR, key));
    } catch {
      return null;
    }
  }
  const store = getStore(STORE);
  const data = await store.get(key, { type: "arrayBuffer" });
  if (!data || data.byteLength === 0) return null;
  return Buffer.from(data);
}
