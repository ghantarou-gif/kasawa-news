"use client";

import { useState } from "react";
import { postCopied, postPoints } from "@/lib/studio/stock-post";
import {
  videoCopyText,
  videoDisplayGloss,
  videoDisplayText,
  videoSchedule,
  videoSlotLabel,
  videoXSource,
} from "@/lib/studio/stock-video";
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

export function VideoStockCard({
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
  const text = videoDisplayText(post);
  const gloss = videoDisplayGloss(post);
  const points = postPoints(post);
  const done = postCopied(post);
  const schedule = videoSchedule(post);
  const slot = videoSlotLabel(post);
  const xSource = videoXSource(post);
  const region = post.region === "海外" || post.region === "日本" ? post.region : "";
  const externalSource = !xSource && post.sourceUrl ? post.sourceUrl : "";
  const [linkCopied, setLinkCopied] = useState(false);

  async function copyEmbed() {
    if (!xSource) return;
    try {
      await navigator.clipboard.writeText(xSource.embedUrl);
      setLinkCopied(true);
      window.setTimeout(() => setLinkCopied(false), 1600);
    } catch {
      setLinkCopied(false);
    }
  }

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
          {slot ? (
            <span className="rounded-xl border border-line px-3 py-1.5 text-[15px] font-black text-ink">{slot}</span>
          ) : null}
        </div>
      ) : null}
      <p className="font-sans text-[12px] tracking-[0.14em] uppercase text-accent">
        {title}
        {region ? <span className="ml-2 normal-case tracking-normal">{region}</span> : null}
        {done ? <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[11px] text-paper">済</span> : null}
      </p>
      {when || post.durationSec ? (
        <p className="mt-2 text-xs text-muted">
          {when}
          {when && post.durationSec ? " · " : null}
          {post.durationSec ? formatDuration(post.durationSec) : null}
        </p>
      ) : null}
      {post.likes != null || post.likesPerHour != null ? (
        <p className="mt-1 text-xs text-muted">
          {post.likes != null ? `いいね ${formatCount(post.likes)}` : null}
          {post.likes != null && post.likesPerHour != null ? " · " : null}
          {post.likesPerHour != null ? `1時間 ${formatCount(post.likesPerHour)}` : null}
        </p>
      ) : null}
      {post.videoUrl ? (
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
      {text ? <pre className="mt-3 whitespace-pre-wrap font-sans text-[16px] leading-7">{text}</pre> : null}
      {gloss ? (
        <div className="mt-3">
          <p className="font-sans text-[12px] tracking-[0.14em] uppercase text-muted">日本語</p>
          <p className="mt-1 text-sm leading-6 text-muted">{gloss}</p>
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
      {xSource ? (
        <div className="mt-4 rounded-2xl border border-line bg-surface px-4 py-3">
          <p className="font-sans text-[12px] font-bold tracking-[0.14em] uppercase text-muted">Xの引用リンク</p>
          {handle ? <p className="mt-1 text-sm text-ink">@{handle}</p> : null}
          <a className="mt-1 block break-all text-[14px] leading-6 text-ink underline" href={xSource.embedUrl} target="_blank" rel="noreferrer">
            {xSource.embedUrl}
          </a>
        </div>
      ) : null}
      {externalSource ? (
        <p className="mt-3 text-xs leading-5 text-muted">
          <a className="underline break-all" href={externalSource} target="_blank" rel="noreferrer">
            出典
          </a>
        </p>
      ) : null}
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="open-btn px-5" type="button" onClick={onCopy}>
          {copied ? "コピーしました" : "本文をコピー"}
        </button>
        {xSource ? (
          <>
            <a className="open-btn px-5" href={xSource.statusUrl} target="_blank" rel="noreferrer">
              引用元を開く
            </a>
            <button className="open-btn px-5" type="button" onClick={() => void copyEmbed()}>
              {linkCopied ? "コピーしました" : "リンクをコピー"}
            </button>
          </>
        ) : null}
        {!xSource && post.videoUrl ? (
          <a className="open-btn px-5" href={post.videoUrl} download rel="noreferrer">
            動画を保存
          </a>
        ) : null}
      </div>
    </article>
  );
}

export function videoCardCopyText(post: StockPost): string {
  return videoCopyText(post);
}
