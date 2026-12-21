"use client";

import { postCopied, postPoints, postText, quoteHref } from "@/lib/studio/stock-post";
import type { StockPost } from "@/lib/studio/types";

function formatWhen(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function formatCount(value: number): string {
  return new Intl.NumberFormat("ja-JP", { maximumFractionDigits: 1 }).format(value);
}

function formatDuration(seconds: number): string {
  const total = Math.max(0, Math.round(seconds));
  const minutes = Math.floor(total / 60);
  const rest = total % 60;
  return `${minutes}:${String(rest).padStart(2, "0")}`;
}

function creditLine(post: StockPost): string {
  if (post.credit?.trim()) return post.credit.trim();
  if (post.sourceHandle?.trim()) return `Credit: @${post.sourceHandle.trim().replace(/^@/, "")}`;
  return "";
}

export function AgentStockCard({
  post,
  title,
  copied,
  onCopy,
}: {
  post: StockPost;
  title: string;
  copied: boolean;
  onCopy: () => void;
}) {
  const when = formatWhen(post.createdAt);
  const credit = creditLine(post);
  const handle = post.sourceHandle?.replace(/^@/, "").trim();
  const showVideo = Boolean(post.videoUrl);
  const showImage = Boolean(post.imageUrl) && !showVideo;
  const text = postText(post);
  const points = postPoints(post);
  const quote = quoteHref(post);
  const done = postCopied(post);

  return (
    <article className={`rounded-2xl border border-line bg-card p-5 ${done ? "opacity-70" : ""}`}>
      <p className="font-sans text-[12px] tracking-[0.14em] uppercase text-accent">
        {title}
        {post.region ? <span className="ml-2 normal-case tracking-normal">{post.region}</span> : null}
        {done ? (
          <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[11px] text-paper">済</span>
        ) : null}
      </p>
      {when || post.durationSec ? (
        <p className="mt-2 text-xs text-muted">
          {when}
          {when && post.durationSec ? " · " : null}
          {post.durationSec ? formatDuration(post.durationSec) : null}
        </p>
      ) : null}
      {post.lane === "video" && (post.likes != null || post.likesPerHour != null) ? (
        <p className="mt-1 text-xs text-muted">
          {post.likes != null ? `いいね ${formatCount(post.likes)}` : null}
          {post.likes != null && post.likesPerHour != null ? " · " : null}
          {post.likesPerHour != null ? `1時間 ${formatCount(post.likesPerHour)}` : null}
        </p>
      ) : null}
      {showVideo ? (
        <div className="mt-3 flex justify-center">
          <video
            className="aspect-[9/16] w-full max-w-[320px] rounded-2xl bg-black object-contain"
            controls
            playsInline
            preload="metadata"
            poster={post.videoPoster || undefined}
            src={post.videoUrl || undefined}
            aria-label={title}
          />
        </div>
      ) : null}
      {showImage ? (
        // Ingested stills can sit on any http(s) host, so this is a plain img.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          className="mx-auto mt-3 max-h-80 w-full max-w-md rounded-2xl object-contain"
          src={post.imageUrl || ""}
          alt=""
        />
      ) : null}
      <pre className="mt-3 whitespace-pre-wrap font-sans text-[16px] leading-7">{text}</pre>
      {post.hooks && post.hooks.length > 0 ? (
        <div className="mt-3 border-t border-line pt-3">
          <p className="font-sans text-[12px] tracking-[0.14em] uppercase text-muted">別の書き出し</p>
          <ol className="mt-2 flex list-decimal flex-col gap-2 pl-5">
            {post.hooks.map((hook, index) => (
              <li key={`${post.id}-hook-${index}`} className="text-sm leading-6">
                {hook}
              </li>
            ))}
          </ol>
        </div>
      ) : null}
      {post.gloss ? (
        <div className="mt-3">
          <p className="font-sans text-[12px] tracking-[0.14em] uppercase text-muted">日本語</p>
          <p className="mt-1 text-sm leading-6 text-muted">{post.gloss}</p>
        </div>
      ) : null}
      {points.length > 0 ? (
        <div className="mt-3">
          <p className="font-sans text-[12px] tracking-[0.14em] uppercase text-muted">解説ポイント</p>
          <ul className="mt-2 flex list-disc flex-col gap-1 pl-5 text-sm leading-6 text-muted">
            {points.map((point) => (
              <li key={point}>{point}</li>
            ))}
          </ul>
        </div>
      ) : null}
      {credit ? <p className="mt-3 text-xs text-muted">{credit}</p> : null}
      {post.sourceUrl ? (
        <p className="mt-2 text-xs leading-5 text-muted">
          {handle ? <span className="mr-2">@{handle}</span> : null}
          <a className="underline break-all" href={post.sourceUrl} target="_blank" rel="noreferrer">
            元の投稿
          </a>
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="open-btn px-5" type="button" onClick={onCopy}>
          {copied ? "コピーしました" : "本文をコピー"}
        </button>
        {post.videoUrl ? (
          <a className="open-btn px-5" href={post.videoUrl} download rel="noreferrer">
            動画を保存
          </a>
        ) : null}
        {showImage && post.imageUrl ? (
          <a className="open-btn px-5" href={post.imageUrl} download rel="noreferrer" target="_blank">
            画像を保存
          </a>
        ) : null}
        {quote ? (
          <a className="open-btn px-5" href={quote} target="_blank" rel="noreferrer">
            引用元Xポストを開く
          </a>
        ) : null}
      </div>
    </article>
  );
}
