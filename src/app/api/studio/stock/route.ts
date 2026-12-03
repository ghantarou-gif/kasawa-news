import { NextResponse } from "next/server";
import { memberRequestOpen } from "@/lib/studio/access";
import { listStock, placeStock, postsForShelf } from "@/lib/studio/stock";
import { isLaneId, placementFor } from "@/lib/studio/story-stock";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  if (!memberRequestOpen(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }
  const shelf = new URL(request.url).searchParams.get("shelf");
  const posts = await listStock();
  return NextResponse.json({ posts: shelf ? postsForShelf(posts, shelf) : posts });
}

export async function POST(request: Request) {
  if (!memberRequestOpen(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as {
    text?: unknown;
    gloss?: unknown;
    lane?: unknown;
    shelf?: unknown;
  } | null;
  const lane = typeof body?.lane === "string" ? body.lane : "";
  const shelf = typeof body?.shelf === "string" ? body.shelf : "all";
  if (!isLaneId(lane) || lane === "reply" || lane === "viral") {
    return NextResponse.json({ error: "この棚には置けません。" }, { status: 400 });
  }
  try {
    const post = await placeStock({
      text: typeof body?.text === "string" ? body.text : "",
      gloss: typeof body?.gloss === "string" ? body.gloss : "",
      ...placementFor(lane, shelf),
    });
    return NextResponse.json({ post, posts: await listStock() });
  } catch (error) {
    const message = error instanceof Error ? error.message : "置けませんでした。";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
