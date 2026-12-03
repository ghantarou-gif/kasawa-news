"use client";

import { useEffect, useMemo, useState } from "react";
import { publicHref } from "@/lib/hosting";
import type { Locale } from "@/lib/locale";
import type { OverseasPost, PublicBuzzConfig } from "@/lib/studio/overseas-rules";
import { formatStamp } from "@/lib/time";

type SortKey = "likes" | "ratio" | "date";

const copy = {
  ja: {
    collect: "今すぐ集める",
    working: "集めています…",
    empty: "まだありません。ボタンを押すか、次の自動実行（毎日 9:15 と 21:15）を待ってください。",
    doneEmpty: "済の投稿はまだありません。",
    summary: (checked: number, added: number, skipped: number) =>
      `確認 ${checked} 件、追加 ${added} 件、見送り ${skipped} 件。`,
    missingApi: "この一覧の収集は Netlify 上の会員サイトで動きます。",
    locked: "会員コードが確認できませんでした。開き直してください。",
    network: "通信に失敗しました。",
    noToken: "X_BEARER_TOKEN が Netlify にまだありません。追加して再デプロイすると集まります。",
    unauthorized: "X_BEARER_TOKEN が拒否されました。Netlify の値を確認してください。",
    forbidden: "X API の権限が足りません。直近検索ができるプランのトークンが必要です。",
    rate: "X API の回数制限です。しばらくしてからもう一度。",
    sortLikes: "いいね",
    sortRatio: "英語の割合",
    sortDate: "日付",
    open: "投稿を開く",
    followers: "フォロワー",
    punch: "いいね/フォロワー",
    likes: "いいね",
    reposts: "リポスト",
    replies: "返信",
    impressions: "表示",
    samples: "英語の返信",
    updated: "最終更新",
    rules: "いまの条件",
  },
  en: {
    collect: "Collect now",
    working: "Collecting…",
    empty: "Nothing yet. Use the button, or wait for the next run (09:15 and 21:15 JST).",
    doneEmpty: "No used posts yet.",
    summary: (checked: number, added: number, skipped: number) =>
      `Checked ${checked}, added ${added}, skipped ${skipped}.`,
    missingApi: "Collection runs on the Netlify member site.",
    locked: "The member code could not be confirmed. Open the page again.",
    network: "The request failed.",
    noToken: "X_BEARER_TOKEN is not set on Netlify yet. Add it and redeploy.",
    unauthorized: "X_BEARER_TOKEN was rejected. Check the Netlify value.",
    forbidden: "The X API token cannot search recent posts.",
    rate: "X API rate limit. Try again later.",
    sortLikes: "Likes",
    sortRatio: "English replies",
    sortDate: "Date",
    open: "Open post",
    followers: "Followers",
    punch: "Likes / follower",
    likes: "Likes",
    reposts: "Reposts",
    replies: "Replies",
    impressions: "Impressions",
    samples: "English replies",
    updated: "Updated",
    rules: "Current rules",
  },
} as const;

function endpoint(): string {
  return publicHref("/api/studio/overseas");
}

function collectEndpoint(): string {
  return publicHref("/api/studio/overseas/collect");
}

function count(value: number | null, locale: Locale): string {
  if (value == null) return "—";
  return new Intl.NumberFormat(locale === "ja" ? "ja-JP" : "en-US").format(value);
}

function punch(value: number | null): string {
  if (value == null) return "—";
  return value.toFixed(value >= 10 ? 0 : 1);
}

function percent(ratio: number): string {
  return `${Math.round(ratio * 100)}%`;
}

function sortPosts(posts: OverseasPost[], key: SortKey): OverseasPost[] {
  return [...posts].sort((a, b) => {
    if (key === "likes") return b.likes - a.likes || b.postedAt.localeCompare(a.postedAt);
    if (key === "ratio") return b.englishReplyRatio - a.englishReplyRatio || b.likes - a.likes;
    return b.postedAt.localeCompare(a.postedAt);
  });
}

function safeThumb(url: string | null): string | null {
  if (!url) return null;
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== "https:" || parsed.hostname !== "pbs.twimg.com") return null;
    return parsed.toString();
  } catch {
    return null;
  }
}

function profileUrl(handle: string): string {
  if (/^[A-Za-z0-9_]{1,15}$/.test(handle)) return `https://x.com/${handle}`;
  return "https://x.com";
}

function statusUrl(handle: string, id: string): string {
  if (/^[A-Za-z0-9_]{1,15}$/.test(handle) && /^\d+$/.test(id)) {
    return `https://x.com/${handle}/status/${id}`;
  }
  if (/^\d+$/.test(id)) return `https://x.com/i/status/${id}`;
  return profileUrl(handle);
}

type Payload = {
  posts?: OverseasPost[];
  updatedAt?: string | null;
  config?: PublicBuzzConfig;
  added?: number;
  checked?: number;
  skipped?: number;
  passedOver?: number;
  remaining?: number;
  rateLimited?: boolean;
  warning?: string | null;
  error?: string;
  code?: string;
};

export function OverseasBoard({
  locale,
  minLikes = 0,
  use = "all",
  onUpdated,
}: {
  locale: Locale;
  minLikes?: number;
  use?: "unused" | "done" | "all";
  onUpdated?: (posts: OverseasPost[]) => void;
}) {
  const text = copy[locale];
  const [posts, setPosts] = useState<OverseasPost[]>([]);
  const [config, setConfig] = useState<PublicBuzzConfig | null>(null);
  const [updatedAt, setUpdatedAt] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("likes");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [note, setNote] = useState("");
  const [missingApi, setMissingApi] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(endpoint())
      .then(async (response) => {
        if (cancelled) return;
        if (response.status === 404) {
          setMissingApi(true);
          return;
        }
        const payload = (await response.json()) as Payload;
        if (response.status === 401) {
          setError(text.locked);
          return;
        }
        if (!response.ok) {
          setError(payload.error || text.network);
          return;
        }
        setPosts(payload.posts ?? []);
        setConfig(payload.config ?? null);
        setUpdatedAt(payload.updatedAt ?? null);
      })
      .catch(() => {
        if (!cancelled) setError(text.network);
      });
    return () => {
      cancelled = true;
    };
  }, [text.locked, text.network]);

  const ranked = useMemo(
    () => sortPosts(posts.filter((post) => post.likes >= minLikes), sort),
    [posts, sort, minLikes],
  );
  const visible = use === "done" ? [] : ranked;

  function errorText(payload: Payload): string {
    if (payload.code === "no_token") return text.noToken;
    if (payload.code === "unauthorized") return text.unauthorized;
    if (payload.code === "forbidden") return text.forbidden;
    if (payload.code === "rate_limit") return text.rate;
    return payload.error || text.network;
  }

  async function collectNow() {
    setBusy(true);
    setError("");
    setNote("");
    try {
      const response = await fetch(collectEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ limit: 3 }),
      });
      const payload = (await response.json().catch(() => ({}))) as Payload;
      if (response.status === 404) {
        setMissingApi(true);
        return;
      }
      if (!response.ok) {
        setError(errorText(payload));
        setNote(text.summary(payload.checked ?? 0, payload.added ?? 0, payload.skipped ?? payload.passedOver ?? 0));
        return;
      }
      const added = payload.added ?? 0;
      const checked = payload.checked ?? 0;
      const skipped = payload.skipped ?? payload.passedOver ?? 0;
      const remaining = payload.remaining ?? 0;
      if (payload.posts) {
        setPosts(payload.posts);
        onUpdated?.(payload.posts);
      }
      if (payload.config) setConfig(payload.config);
      if (payload.updatedAt) setUpdatedAt(payload.updatedAt);
      const more =
        remaining > 0
          ? locale === "ja"
            ? "まだ候補が残っています。もう一度押すと続きます。"
            : "More candidates are waiting. Press again to continue."
          : "";
      setNote([text.summary(checked, added, skipped), more, payload.warning ?? ""].filter(Boolean).join(" "));
    } catch {
      setError(text.network);
    } finally {
      setBusy(false);
    }
  }

  const age =
    config && config.maxAgeDays >= 365
      ? locale === "ja"
        ? `過去${Math.round(config.maxAgeDays / 365)}年`
        : `past ${Math.round(config.maxAgeDays / 365)} years`
      : config
        ? locale === "ja"
          ? `${config.maxAgeDays}日以内`
          : `last ${config.maxAgeDays} days`
        : "";
  const rules = config
    ? locale === "ja"
      ? `いいね ${count(config.minLikes, locale)} 以上 / ${age} / 英語の返信 ${percent(config.minEnglishRatio)} 以上（${config.minReplies} 件以上見て、英語 ${config.minEnglishReplies} 件以上） / フォロワー ${config.maxFollowers === 0 ? "上限なし" : `${count(config.maxFollowers, locale)} 以下`}`
      : `${count(config.minLikes, locale)}+ likes / ${age} / ${percent(config.minEnglishRatio)}+ English replies (sample ${config.minReplies}, at least ${config.minEnglishReplies} English) / followers ${config.maxFollowers === 0 ? "uncapped" : `≤ ${count(config.maxFollowers, locale)}`}`
    : "";

  return (
    <div className="mt-8">
      <div className="flex flex-wrap items-center gap-3">
        <button
          className="open-btn px-5 disabled:opacity-60"
          type="button"
          onClick={collectNow}
          disabled={busy || missingApi}
          aria-busy={busy}
        >
          {busy ? text.working : text.collect}
        </button>
        <div className="chip-nav" role="group" aria-label={text.rules}>
          {(
            [
              ["likes", text.sortLikes],
              ["ratio", text.sortRatio],
              ["date", text.sortDate],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              className={`chip ${sort === key ? "chip-active" : ""}`}
              aria-pressed={sort === key}
              onClick={() => setSort(key)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      {rules ? (
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">
          {text.rules}: {rules}
          {updatedAt ? ` / ${text.updated} ${formatStamp(updatedAt)}` : ""}
        </p>
      ) : null}
      {config && !config.hasToken && !error ? (
        <p className="mt-3 max-w-2xl text-sm leading-6 text-muted">{text.noToken}</p>
      ) : null}
      {error ? (
        <p className="mt-3 text-sm text-accent" role="alert">
          {error}
        </p>
      ) : null}
      {note ? (
        <p className="mt-3 text-sm leading-6 text-muted" role="status">
          {note}
        </p>
      ) : null}
      <div className="mt-6 flex flex-col gap-3">
        {missingApi ? <p className="text-sm text-muted">{text.missingApi}</p> : null}
        {!missingApi && visible.length === 0 ? (
          <p className="text-sm text-muted">{use === "done" ? text.doneEmpty : text.empty}</p>
        ) : null}
        {visible.map((post) => {
          const thumb = safeThumb(post.thumbnailUrl);
          return (
            <article key={post.id} className="rounded-2xl border border-line bg-card p-5">
              <div className="flex flex-col gap-4 sm:flex-row">
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={thumb}
                    alt=""
                    className="h-40 w-full rounded-xl object-cover sm:h-28 sm:w-40"
                  />
                ) : null}
                <div className="min-w-0 flex-1">
                  <p className="font-sans text-[12px] tracking-[0.08em] text-muted">
                    {formatStamp(post.postedAt)}
                  </p>
                  <p className="mt-1 text-[17px] font-bold leading-7">
                    <a href={profileUrl(post.handle)} rel="noopener noreferrer" target="_blank">
                      {post.name || post.handle} @{post.handle}
                    </a>
                  </p>
                  <p className="mt-1 text-sm text-muted">
                    {text.followers} {count(post.followers, locale)} · {text.punch} {punch(post.likesPerFollower)}
                  </p>
                  <p className="mt-2 whitespace-pre-wrap text-[16px] leading-7">{post.text}</p>
                  <p className="mt-3 text-sm leading-6">
                    {text.likes} {count(post.likes, locale)} · {text.reposts} {count(post.reposts, locale)} · {text.replies}{" "}
                    {count(post.replies, locale)} · {text.impressions} {count(post.impressions, locale)} · {text.sortRatio}{" "}
                    {percent(post.englishReplyRatio)}（{post.englishReplyCount}/{post.replySampleSize}）
                  </p>
                  <a
                    className="mt-3 inline-block text-sm text-accent"
                    href={statusUrl(post.handle, post.id)}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    {text.open}
                  </a>
                </div>
              </div>
              {post.sampleReplies.length > 0 ? (
                <div className="mt-4 border-t border-line pt-3">
                  <p className="font-sans text-[12px] tracking-[0.12em] uppercase text-accent">{text.samples}</p>
                  <ul className="mt-2 flex flex-col gap-2">
                    {post.sampleReplies.map((reply) => (
                      <li key={reply.id} className="rounded-xl bg-surface px-3 py-2">
                        <a
                          className="text-sm font-bold"
                          href={statusUrl(reply.handle, reply.id)}
                          rel="noopener noreferrer"
                          target="_blank"
                        >
                          @{reply.handle || "user"}
                        </a>
                        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-muted">{reply.text}</p>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
