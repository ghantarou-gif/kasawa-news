import { NextResponse } from "next/server";
import { memberRequestOpen } from "@/lib/studio/access";
import { collectOverseasResult } from "@/lib/studio/overseas-collect";
import { memberCollectLimit, publicBuzzConfig } from "@/lib/studio/overseas-rules";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

export async function POST(request: Request) {
  if (!memberRequestOpen(request)) {
    return NextResponse.json({ error: "Locked." }, { status: 401 });
  }
  const body = (await request.json().catch(() => null)) as { limit?: unknown } | null;
  const limit = memberCollectLimit(body?.limit, publicBuzzConfig().maxCandidates);
  const result = await collectOverseasResult(limit);
  return NextResponse.json(result.body, { status: result.status });
}
