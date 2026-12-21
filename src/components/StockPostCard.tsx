"use client";

import { UNCATEGORIZED } from "@/lib/studio/stock-categories";
import { imageSrc, postCategory, postCopied, postImages, postPoints, postText, quoteHref } from "@/lib/studio/stock-post";
import type { StockPost } from "@/lib/studio/types";

export function StockPostCard({
  post,
  copied,
  categories,
  onCopy,
  onMove,
}: {
  post: StockPost;
  copied: boolean;
  categories: string[];
  onCopy: () => void;
  onMove: (category: string) => void;
}) {
  const text = postText(post);
  const explicitTitle = typeof post.title === "string" ? post.title.trim() : "";
  const category = postCategory(post);
  const images = postImages(post);
  const points = postPoints(post);
  const quote = quoteHref(post);
  const done = postCopied(post);

  return (
    <article className={`rounded-2xl border border-line bg-card p-5 ${done ? "opacity-70" : ""}`}>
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
      </div>
      <label className="mt-4 flex flex-col gap-2 text-sm text-muted sm:flex-row sm:items-center">
        <span>カテゴリを移す</span>
        <select
          className="min-h-11 rounded-full border border-line bg-card px-3 text-[14px] text-ink"
          value={post.category?.trim() || UNCATEGORIZED}
          onChange={(event) => {
            const next = event.target.value;
            if (next) onMove(next === UNCATEGORIZED ? "" : next);
          }}
        >
          <option value="">選ぶ</option>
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
