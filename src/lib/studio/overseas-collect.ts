import { createXClient } from "./overseas-x";
import { readOverseas, writeOverseas } from "./overseas-store";
import {
  XApiError,
  bearerToken,
  clampLimit,
  publicBuzzConfig,
  readBuzzConfig,
  recentPostQuery,
  runCollect,
  searchStartTime,
  type CollectReport,
} from "./overseas-rules";

export async function collectOverseas(limit?: number): Promise<CollectReport> {
  const config = readBuzzConfig();
  const token = bearerToken();
  if (!token) {
    throw new XApiError(
      "X_BEARER_TOKEN が未設定です。Netlify の環境変数に追加してください。",
      400,
    );
  }
  const now = new Date();
  const source = createXClient(token, config.replySample);
  const state = await readOverseas();
  const result = await runCollect({
    config,
    state,
    now,
    limit: clampLimit(limit, config.maxCandidates),
    search: () =>
      source.searchPosts(
        recentPostQuery(config.minLikes),
        searchStartTime(now, config.maxAgeDays),
        state.archiveUntil,
      ),
    replies: (postId) => source.searchReplies(postId),
  });
  await writeOverseas(result.state);
  return {
    ...result.report,
    posts: result.state.posts,
    updatedAt: result.state.updatedAt,
    config: publicBuzzConfig(),
  };
}

export function collectErrorCode(error: XApiError): string {
  if (error.status === 400) return "no_token";
  if (error.status === 401) return "unauthorized";
  if (error.status === 403) return "forbidden";
  if (error.status === 429) return "rate_limit";
  return "x_api";
}

export async function collectOverseasResult(
  limit?: number,
): Promise<{ status: number; body: CollectReport & { skipped: number } | { error: string; code: string } }> {
  try {
    const report = await collectOverseas(limit);
    return { status: 200, body: { ...report, skipped: report.passedOver } };
  } catch (error) {
    if (error instanceof XApiError) {
      const status = error.status === 429 ? 429 : error.status === 400 ? 400 : 502;
      return { status, body: { error: error.message, code: collectErrorCode(error) } };
    }
    const message = error instanceof Error ? error.message : "収集に失敗しました。";
    return { status: 500, body: { error: message, code: "x_api" } };
  }
}
