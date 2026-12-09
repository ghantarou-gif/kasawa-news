import { NextResponse } from "next/server";
import { cronRequestOk, memberRequestOpen } from "@/lib/studio/access";
import { appendStock, listStock } from "@/lib/studio/stock";
import { cardToPost, nextShortCard } from "@/lib/studio/short-stock";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!cronRequestOk(request) && !memberRequestOpen(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }
  const now = new Date();
  const card = nextShortCard(await listStock(), now);
  if (!card) return NextResponse.json({ added: 0, posts: [] });
  const post = cardToPost(card, now);
  await appendStock([post]);
  return NextResponse.json({ added: 1, posts: [post] });
}
