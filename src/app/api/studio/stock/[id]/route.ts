import { NextResponse } from "next/server";
import { memberRequestOpen } from "@/lib/studio/access";
import { updateStockPost } from "@/lib/studio/stock";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!memberRequestOpen(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as {
    category?: unknown;
    shelf?: unknown;
    isTrend?: unknown;
    isTrendSchedule?: unknown;
  } | null;
  const patch: { category?: string; shelf?: string | null; isTrend?: boolean; isTrendSchedule?: boolean } = {};
  if (typeof body?.category === "string") patch.category = body.category;
  if (body?.shelf === null || typeof body?.shelf === "string") patch.shelf = body.shelf;
  if (typeof body?.isTrend === "boolean") patch.isTrend = body.isTrend;
  if (typeof body?.isTrendSchedule === "boolean") patch.isTrendSchedule = body.isTrendSchedule;
  if (
    patch.category === undefined &&
    patch.shelf === undefined &&
    patch.isTrend === undefined &&
    patch.isTrendSchedule === undefined
  ) {
    return NextResponse.json({ error: "カテゴリか棚を指定してください。" }, { status: 400 });
  }
  try {
    const post = await updateStockPost(id, patch);
    if (!post) return NextResponse.json({ error: "Not found." }, { status: 404 });
    return NextResponse.json({ post });
  } catch (error) {
    const message = error instanceof Error ? error.message : "カテゴリを変えられませんでした。";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
