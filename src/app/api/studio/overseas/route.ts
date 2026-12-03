import { NextResponse } from "next/server";
import { cronRequestOk, memberRequestOpen } from "@/lib/studio/access";
import { collectOverseasResult } from "@/lib/studio/overseas-collect";
import { readOverseas } from "@/lib/studio/overseas-store";
import { publicBuzzConfig } from "@/lib/studio/overseas-rules";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function GET(request: Request) {
  if (!memberRequestOpen(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }
  const state = await readOverseas();
  return NextResponse.json({
    posts: state.posts,
    updatedAt: state.updatedAt,
    config: publicBuzzConfig(),
  });
}

export async function POST(request: Request) {
  if (!cronRequestOk(request) && !memberRequestOpen(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { limit?: unknown } | null;
  const limit = typeof body?.limit === "number" && Number.isFinite(body.limit) ? body.limit : undefined;
  const result = await collectOverseasResult(limit);
  return NextResponse.json(result.body, { status: result.status });
}
