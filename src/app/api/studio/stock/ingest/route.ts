import { NextResponse } from "next/server";
import { stockIngestOk } from "@/lib/studio/access";
import { readStock, saveStock } from "@/lib/studio/stock";
import { STOCK_INGEST_LIMIT, applyIngest, itemsFromBody } from "@/lib/studio/stock-ingest";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!stockIngestOk(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }

  const body = await request.json().catch(() => null);
  const items = itemsFromBody(body);
  if (!items) {
    return NextResponse.json({ error: "items の配列で送ってください。" }, { status: 400 });
  }
  if (items.length === 0) {
    return NextResponse.json({ error: "items が空です。" }, { status: 400 });
  }
  if (items.length > STOCK_INGEST_LIMIT) {
    return NextResponse.json({ error: `一度に送れるのは${STOCK_INGEST_LIMIT}件までです。` }, { status: 400 });
  }

  try {
    const result = applyIngest(await readStock(), items);
    if (result.added.length > 0) await saveStock(result.posts);
    const payload = {
      added: result.added.length,
      skipped: result.skipped.length,
      skippedItems: result.skipped,
      errors: result.errors,
      posts: result.added,
    };
    if (result.added.length === 0 && result.errors.length > 0) {
      return NextResponse.json(payload, { status: 400 });
    }
    return NextResponse.json(payload);
  } catch (error) {
    const message = error instanceof Error ? error.message : "置けませんでした。";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
