import { NextResponse } from "next/server";
import { cronRequestOk, memberRequestOpen } from "@/lib/studio/access";
import { geminiConfigured } from "@/lib/studio/gemini";
import { generateGeminiStockPost } from "@/lib/studio/gemini-stock";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

async function replenish(): Promise<NextResponse> {
  if (!geminiConfigured()) {
    return NextResponse.json({ error: "GEMINI_API_KEY を設定してください。" }, { status: 500 });
  }
  try {
    const post = await generateGeminiStockPost();
    return NextResponse.json({ added: 1, posts: [post] });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Gemini stock failed.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

function allowed(request: Request): boolean {
  return cronRequestOk(request) || memberRequestOpen(request);
}

export async function POST(request: Request) {
  if (!allowed(request)) return NextResponse.json({ error: "Locked." }, { status: 401 });
  return replenish();
}

export async function GET(request: Request) {
  if (!cronRequestOk(request)) return NextResponse.json({ error: "Locked." }, { status: 401 });
  return replenish();
}
