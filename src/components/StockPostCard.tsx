"use client";

import { UNCATEGORIZED } from "@/lib/studio/stock-categories";
import {
  imageSrc,
  postCategory,
  postCopied,
  postImages,
  postPoints,
  postText,
  postTrendKeyword,
  postTrendReason,
  quoteHref,
} from "@/lib/studio/stock-post";
import { isTrendPost, parseTrendSchedule, TREND_MOVE_VALUE } from "@/lib/studio/stock-trend";
import type { StockPost } from "@/lib/studio/types";

export function StockPostCard({
  post,
  copied,
  categories,
  trendShelf = false,
  onCopy,
  onMove,
  onMoveTrend,
  onLeaveTrend,
}: {
  post: StockPost;
  copied: boolean;
  categories: string[];
  trendShelf?: boolean;
  onCopy: () => void;
  onMove: (category: string) => void;
  onMoveTrend?: () => void;
  onLeaveTrend?: () => void;
}) {
  const text = postText(post);
  const explicitTitle = typeof post.title === "string" ? post.title.trim() : "";
  const category = postCategory(post);
  const images = postImages(post);
  const points = postPoints(post);
  const quote = quoteHref(post);
  const done = postCopied(post);
  const onTrend = trendShelf || isTrendPost(post);
  const schedule = onTrend ? parseTrendSchedule(post) : null;
  const trendReason = onTrend ? postTrendReason(post) : "";
  const trendKeyword = onTrend ? postTrendKeyword(post) : "";

  return (
    <article className={`rounded-2xl border border-line bg-card p-5 ${done ? "opacity-70" : ""}`}>
      {schedule ? (
        <div className="mb-3 flex flex-wrap items-center gap-2">
          {schedule.orderLabel ? (
            <span className="rounded-xl bg-ink px-3 py-1.5 text-[18px] font-black tracking-wide text-paper">
              {schedule.orderLabel}
            </span>
          ) : null}
          <span className="rounded-xl bg-accent px-3 py-1.5 text-[18px] font-black text-white">{schedule.dateLabel}</span>
          {schedule.timeLabel ? (
            <span className="rounded-xl border border-ink px-3 py-1.5 text-[18px] font-black text-ink">
              {schedule.timeLabel}
            </span>
          ) : null}
        </div>
      ) : null}
      {trendKeyword ? (
        <p className="mb-3">
          <span className="inline-flex max-w-full flex-wrap items-center gap-2 rounded-full border border-ink bg-ink px-3 py-1.5 text-[13px] font-bold text-paper">
            <span className="tracking-[0.08em] text-[#f0c36a]">狙うワード</span>
            <span className="break-all">{trendKeyword}</span>
          </span>
        </p>
      ) : null}
      {trendReason ? (
        <div className="mb-3 rounded-2xl border border-[#f0c36a] bg-[#fff6dc] px-4 py-3">
          <p className="font-sans text-[12px] font-bold tracking-[0.14em] text-[#8a5a00]">選定理由</p>
          <p className="mt-1 text-[15px] leading-7 text-ink">{trendReason}</p>
        </div>
      ) : null}
      <p className="font-sans text-[12px] tracking-[0.14em] uppercase text-accent">
        {category}
        {done ? <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[11px] text-paper">済</span> : null}
      </p>
      {explicitTitle ? <h3 className="mt-2 text-[17px] font-bold leading-7">{explicitTitle}</h3> : null}
      <pre className="mt-3 whitespace-pre-wrap font-sans text-[16px] leading-7">{text}</pre>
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
      {images.length > 0 ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {images.map((image, index) => {
            const src = imageSrc(image);
            return (
              <figure key={`${post.id}-image-${index}`} className="overflow-hidden rounded-2xl border border-line bg-surface">
                {/* Stock images can sit on any http(s) host. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img className="max-h-80 w-full object-contain" src={src} alt={image.alt || image.credit || ""} />
                <figcaption className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 text-xs text-muted">
                  <span>{image.credit || image.alt || `画像 ${index + 1}`}</span>
                  <a className="underline" href={src} download rel="noreferrer" target="_blank">
                    画像を保存
                  </a>
                </figcaption>
                {image.sourceUrl ? (
                  <p className="px-3 pb-2 text-xs">
                    <a className="underline break-all" href={image.sourceUrl} target="_blank" rel="noreferrer">
                      画像の出典
                    </a>
                  </p>
                ) : null}
              </figure>
            );
          })}
        </div>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="open-btn px-5" type="button" onClick={onCopy}>
          {copied ? "コピーしました" : "本文をコピー"}
        </button>
        {quote ? (
          <a className="open-btn px-5" href={quote} target="_blank" rel="noreferrer">
            引用元Xポストを開く
          </a>
        ) : null}
        {onMoveTrend && !onTrend ? (
          <button className="open-btn px-5" type="button" onClick={onMoveTrend}>
            トレンド投稿棚へ
          </button>
        ) : null}
        {onLeaveTrend && onTrend ? (
          <button className="open-btn px-5" type="button" onClick={onLeaveTrend}>
            トレンド棚から外す
          </button>
        ) : null}
      </div>
      <label className="mt-4 flex flex-col gap-2 text-sm text-muted sm:flex-row sm:items-center">
        <span>カテゴリを移す</span>
        <select
          className="min-h-11 rounded-full border border-line bg-card px-3 text-[14px] text-ink"
          value={onTrend ? TREND_MOVE_VALUE : post.category?.trim() || UNCATEGORIZED}
          onChange={(event) => {
            const next = event.target.value;
            if (!next) return;
            if (next === TREND_MOVE_VALUE) {
              onMoveTrend?.();
              return;
            }
            onMove(next === UNCATEGORIZED ? "" : next);
          }}
        >
          <option value="">選ぶ</option>
          <option value={TREND_MOVE_VALUE}>🔥 トレンド投稿棚</option>
          {categories.map((item) => (
            <option key={item} value={item}>
              {item}
            </option>
          ))}
        </select>
      </label>
    </article>
  );
}
