import { NextResponse } from "next/server";
import { memberRequestOpen } from "@/lib/studio/access";
import { listStock } from "@/lib/studio/stock";
import { readStockImage } from "@/lib/studio/stock-images";

export const dynamic = "force-dynamic";

export async function GET(
  request: Request,
  context: { params: Promise<{ id: string; index: string }> },
) {
  if (!memberRequestOpen(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }
  const { id, index: indexText } = await context.params;
  const index = Number(indexText);
  if (!Number.isInteger(index)) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  const posts = await listStock();
  const post = posts.find((item) => item.id === id);
  const shot = post?.shots?.[index];
  if (!post || !shot?.stored) {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }

  try {
    const bytes = await readStockImage(id, index);
    if (!bytes) return NextResponse.json({ error: "Not found." }, { status: 404 });
    return new NextResponse(new Uint8Array(bytes), {
      headers: {
        "Content-Type": shot.mime || "image/png",
        "Cache-Control": "private, no-store",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found." }, { status: 404 });
  }
}
