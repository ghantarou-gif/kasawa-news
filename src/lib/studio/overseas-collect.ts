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
