import {
  XApiError,
  normalizeReplies,
  normalizeSearchBody,
  readNextToken,
  type RawPost,
  type RawReply,
} from "./overseas-rules";

const API = "https://api.x.com/2";

async function xGet(
  path: string,
  params: Record<string, string>,
  bearer: string,
): Promise<unknown> {
  const url = new URL(`${API}${path}`);
  for (const [key, value] of Object.entries(params)) {
    if (value) url.searchParams.set(key, value);
  }
  const response = await fetch(url, {
    headers: { Authorization: `Bearer ${bearer}` },
    cache: "no-store",
  });
  const body: unknown = await response.json().catch(() => null);
  if (response.ok) return body;
  const detail = errorDetail(body);
  if (response.status === 429) {
    throw new XApiError("X API の回数制限に達しました。しばらくしてからもう一度集めてください。", 429);
  }
  if (response.status === 401) {
    throw new XApiError("X_BEARER_TOKEN が拒否されました。Netlify の環境変数を確認してください。", 401);
  }
  if (response.status === 403) {
    throw new XApiError(
      "X API の権限が足りません。過去10年を検索できるプランの Bearer トークンが必要です。",
      403,
    );
  }
  const suffix = detail ? ` ${detail}` : "";
  throw new XApiError(`X API がエラーを返しました（${response.status}）。${suffix}`.trim(), response.status);
}

function errorDetail(body: unknown): string {
  if (!body || typeof body !== "object") return "";
  const record = body as { title?: unknown; detail?: unknown };
  const text = [record.title, record.detail].filter((item) => typeof item === "string").join(": ");
  return text.slice(0, 180);
}

export type XSource = {
  searchPosts: (query: string, startTime: string, endTime?: string | null) => Promise<RawPost[]>;
  searchReplies: (conversationId: string) => Promise<RawReply[]>;
};

export function createXClient(bearer: string, replySample: number): XSource {
  return {
    async searchPosts(query, startTime, endTime) {
      const posts: RawPost[] = [];
      let token = "";
      for (let page = 0; page < 2; page += 1) {
        const params: Record<string, string> = {
          query,
          max_results: "100",
          start_time: startTime,
          "tweet.fields":
            "created_at,public_metrics,author_id,lang,conversation_id,attachments,note_tweet",
          "user.fields": "description,public_metrics,verified_type,location,name,username",
          expansions: "author_id,attachments.media_keys",
          "media.fields": "url,preview_image_url,type",
        };
        if (endTime) params.end_time = endTime;
        if (token) params.pagination_token = token;
        const body = await xGet("/tweets/search/all", params, bearer);
        posts.push(...normalizeSearchBody(body));
        token = readNextToken(body);
        if (!token) break;
      }
      return posts;
    },
    async searchReplies(conversationId) {
      const body = await xGet(
        "/tweets/search/all",
        {
          query: `conversation_id:${conversationId} is:reply`,
          max_results: String(Math.min(100, Math.max(10, replySample))),
          "tweet.fields": "created_at,lang,author_id,conversation_id",
          "user.fields": "name,username",
          expansions: "author_id",
        },
        bearer,
      );
      return normalizeReplies(body);
    },
  };
}
