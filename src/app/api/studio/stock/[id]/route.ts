import { NextResponse } from "next/server";
import { memberRequestOpen } from "@/lib/studio/access";
import { setStockCategory } from "@/lib/studio/stock";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  if (!memberRequestOpen(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }
  const { id } = await context.params;
  const body = (await request.json().catch(() => null)) as { category?: unknown } | null;
  if (typeof body?.category !== "string") {
    return NextResponse.json({ error: "カテゴリを指定してください。" }, { status: 400 });
  }
  try {
    const post = await setStockCategory(id, body.category);
    if (!post) return NextResponse.json({ error: "Not found." }, { status: 404 });
    return NextResponse.json({ post });
  } catch (error) {
    const message = error instanceof Error ? error.message : "カテゴリを変えられませんでした。";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
