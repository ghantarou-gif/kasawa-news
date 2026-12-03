import { NextResponse } from "next/server";
import { cronRequestOk, memberRequestOpen } from "@/lib/studio/access";
import { collectErrorCode, collectOverseas } from "@/lib/studio/overseas-collect";
import { readOverseas } from "@/lib/studio/overseas-store";
import { XApiError, publicBuzzConfig } from "@/lib/studio/overseas-rules";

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
  try {
    return NextResponse.json(await collectOverseas(limit));
  } catch (error) {
    if (error instanceof XApiError) {
      const status = error.status === 429 ? 429 : error.status === 400 ? 400 : 502;
      return NextResponse.json({ error: error.message, code: collectErrorCode(error) }, { status });
    }
    const message = error instanceof Error ? error.message : "収集に失敗しました。";
    return NextResponse.json({ error: message, code: "x_api" }, { status: 500 });
  }
}
