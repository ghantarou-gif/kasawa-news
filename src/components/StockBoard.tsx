"use client";

import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import type { Locale } from "@/lib/locale";
import {
  stockShelfHref,
  stockShelves,
  storyGenres,
  type StockShelfId,
} from "@/lib/studio/stock-shelves";
import type { StockPost } from "@/lib/studio/types";

const tones = [
  {
    border: "border-[hsl(14,90%,55%)]",
    bg: "bg-[hsl(14,30%,12%)]",
    badge: "bg-[hsl(14,90%,55%)] text-white",
    title: "text-[hsl(14,100%,86%)]",
    ring: "border-[hsl(14,90%,55%)]",
  },
  {
    border: "border-[hsl(160,60%,45%)]",
    bg: "bg-[hsl(160,30%,11%)]",
    badge: "bg-[hsl(160,60%,45%)] text-white",
    title: "text-[hsl(160,80%,82%)]",
    ring: "border-[hsl(160,60%,45%)]",
  },
  {
    border: "border-[hsl(45,95%,55%)]",
    bg: "bg-[hsl(45,30%,12%)]",
    badge: "bg-[hsl(45,95%,55%)] text-[#3d260f]",
    title: "text-[hsl(48,100%,85%)]",
    ring: "border-[hsl(45,95%,55%)]",
  },
  {
    border: "border-[hsl(270,60%,55%)]",
    bg: "bg-[hsl(270,25%,12%)]",
    badge: "bg-[hsl(270,60%,55%)] text-white",
    title: "text-[hsl(270,80%,84%)]",
    ring: "border-[hsl(270,60%,55%)]",
  },
  {
    border: "border-[hsl(210,80%,50%)]",
    bg: "bg-[hsl(210,30%,12%)]",
    badge: "bg-[hsl(210,80%,50%)] text-white",
    title: "text-[hsl(210,90%,84%)]",
    ring: "border-[hsl(210,80%,50%)]",
  },
  {
    border: "border-[hsl(340,70%,55%)]",
    bg: "bg-[hsl(340,28%,12%)]",
    badge: "bg-[hsl(340,70%,55%)] text-white",
    title: "text-[hsl(340,85%,84%)]",
    ring: "border-[hsl(340,70%,55%)]",
  },
];

type UseFilter = "unused" | "done" | "all";

function byCopied(a: StockPost, b: StockPost): number {
  const copied = Number(Boolean(a.copiedAt)) - Number(Boolean(b.copiedAt));
  if (copied !== 0) return copied;
  return b.createdAt.localeCompare(a.createdAt);
}

function preview(text: string): string {
  const lines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean);
  const first = lines[0] ?? "無題";
  const second = lines[1] ?? "";
  const joined = first.length < 48 && second ? `${first} ${second}` : first;
  return joined.length > 96 ? `${joined.slice(0, 96)}…` : joined;
}

function stamp(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export function StockBoard({
  shelf = "story",
  genre = "",
  counts,
  extra,
}: {
  shelf?: StockShelfId;
  genre?: string;
  counts?: Partial<Record<StockShelfId, number>>;
  extra?: React.ReactNode;
}) {
  const params = useParams<{ locale: string }>();
  const locale: Locale = params.locale === "en" ? "en" : "ja";
  const activeGenre = storyGenres.some((item) => item.id === genre) ? genre : "";
  const [posts, setPosts] = useState<StockPost[]>([]);
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState("");
  const [use, setUse] = useState<UseFilter>("unused");
  const [openId, setOpenId] = useState("");
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/studio/stock?shelf=${shelf}`, { cache: "no-store", credentials: "same-origin" })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as { posts?: StockPost[] } | null;
        if (cancelled) return;
        if (!response.ok || !payload || !Array.isArray(payload.posts)) {
          setReady(true);
          if (posts.length === 0) setError("在庫を読み込めませんでした。");
          return;
        }
        setError("");
        setPosts((current) => {
          if (payload.posts!.length === 0 && current.length > 0) return current;
          const copied = new Map(current.filter((post) => post.copiedAt).map((post) => [post.id, post.copiedAt]));
          return payload.posts!
            .map((post) => ({ ...post, copiedAt: post.copiedAt || copied.get(post.id) || null }))
            .sort(byCopied);
        });
        setReady(true);
      })
      .catch(() => {
        if (!cancelled) {
          setReady(true);
          setError("在庫を読み込めませんでした。");
        }
      });
    return () => {
      cancelled = true;
    };
    // Reload when the shelf changes. Local copied marks are merged inside the setter.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shelf]);

  const onShelf =
    shelf === "story"
      ? posts.filter((post) => !activeGenre || (activeGenre === "older" ? !post.genre : post.genre === activeGenre))
      : posts;
  const unused = onShelf.filter((post) => !post.copiedAt).length;
  const visible = onShelf.filter((post) => (use === "unused" ? !post.copiedAt : use === "done" ? Boolean(post.copiedAt) : true));
  const meta = stockShelves.find((item) => item.id === shelf) ?? stockShelves[0];
  const genreMeta = storyGenres.find((item) => item.id === activeGenre);
  const storyHref = stockShelfHref(locale, "story");

  async function copyPost(post: StockPost) {
    setError("");
    try {
      await navigator.clipboard.writeText(post.text);
    } catch {
      setError("コピーできませんでした。");
      return;
    }
    const stamped = post.copiedAt || new Date().toISOString();
    setCopiedId(post.id);
    setPosts((current) => current.map((item) => (item.id === post.id ? { ...item, copiedAt: stamped } : item)).sort(byCopied));
    const response = await fetch(`/api/studio/stock/${post.id}/copied?shelf=${shelf}`, { method: "POST", cache: "no-store" });
    const payload = (await response.json().catch(() => ({}))) as { post?: StockPost; error?: string };
    if (!response.ok || !payload.post?.copiedAt) {
      setCopiedId("");
      setPosts((current) =>
        current.map((item) => (item.id === post.id ? { ...item, copiedAt: post.copiedAt } : item)).sort(byCopied),
      );
      setError(payload.error || "済にできませんでした。もう一度コピーしてください。");
      return;
    }
    const saved = payload.post;
    setPosts((current) =>
      current
        .map((item) => (item.id === saved.id ? { ...item, ...saved, copiedAt: saved.copiedAt || stamped } : item))
        .sort(byCopied),
    );
  }

  async function addHit() {
    setError("");
    setBusy(true);
    try {
      const response = await fetch("/api/studio/stock/gemini", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{}",
        cache: "no-store",
        credentials: "same-origin",
      });
      const payload = (await response.json().catch(() => ({}))) as { posts?: StockPost[]; error?: string };
      if (!response.ok) throw new Error(payload.error || "追加に失敗しました。");
      const added = payload.posts ?? [];
      if (added.length > 0) {
        setPosts((current) => [...added, ...current.filter((post) => !added.some((item) => item.id === post.id))].sort(byCopied));
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "追加に失敗しました。");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="overflow-hidden rounded-3xl bg-[#11121d] px-4 py-8 text-white sm:px-7 sm:py-10">
      <header className="relative mx-auto max-w-3xl overflow-hidden px-2 text-center">
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-br from-[hsl(14,90%,55%)] via-[hsl(30,90%,50%)] to-[hsl(45,95%,55%)] opacity-10" />
        <p className="relative text-[11px] font-bold tracking-[0.28em] text-gray-400 uppercase">Story stock</p>
        <div className="relative mt-4 flex flex-wrap justify-center gap-2">
          {stockShelves.map((item) => {
            const active = item.id === shelf;
            const count = active && ready ? posts.filter((post) => !post.copiedAt).length : counts?.[item.id];
            return (
              <a
                key={item.id}
                href={stockShelfHref(locale, item.id)}
                className={
                  active
                    ? "rounded-full bg-white px-3 py-1.5 text-xs font-bold text-[#11121d]"
                    : "rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-gray-200"
                }
                aria-current={active ? "page" : undefined}
                aria-label={typeof count === "number" ? `${item.name} 未使用 ${count}` : item.name}
              >
                {item.name}
                {typeof count === "number" ? (
                  <span className={active ? "ml-1.5 tabular-nums text-[#f45525]" : "ml-1.5 tabular-nums text-gray-300"}>
                    {count}
                  </span>
                ) : null}
              </a>
            );
          })}
        </div>
        <h1 className="relative mt-3 text-3xl leading-tight font-black sm:text-5xl">
          投稿在庫の
          <span className="text-[#f45525]">{shelf === "story" ? (activeGenre ? genreMeta?.label : "物語") : meta.name}</span>
        </h1>
        <p className="relative mx-auto mt-3 max-w-xl text-sm leading-7 text-gray-300 sm:text-base">
          {shelf === "story" ? (genreMeta?.blurb ?? meta.blurb) : meta.blurb}
        </p>
        {shelf === "story" ? (
          <div className="relative mt-4 flex flex-wrap justify-center gap-2" aria-label="物語のジャンル">
            {storyGenres.map((item) => {
              const active = item.id === activeGenre;
              const count = posts.filter(
                (post) => !post.copiedAt && (item.id === "" || (item.id === "older" ? !post.genre : post.genre === item.id)),
              ).length;
              const href = item.id ? `${storyHref}?genre=${item.id}` : storyHref;
              return (
                <a
                  key={item.id || "all"}
                  href={href}
                  className={
                    active
                      ? "rounded-full bg-[hsl(14,90%,55%)] px-3 py-1.5 text-xs font-bold text-white"
                      : "rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-gray-200"
                  }
                  aria-current={active ? "page" : undefined}
                >
                  {item.label}
                  <span className="ml-1.5 tabular-nums">{count}</span>
                </a>
              );
            })}
          </div>
        ) : null}
        {shelf === "hits" ? (
          <button
            className="relative mt-4 rounded-full bg-white px-5 py-2 text-sm font-black text-[#11121d] disabled:opacity-60"
            type="button"
            onClick={() => void addHit()}
            disabled={busy}
          >
            {busy ? "作業中…" : "5万いいねの型で1本"}
          </button>
        ) : null}
        {extra}
      </header>
      <div className="relative mt-6 flex flex-wrap justify-center gap-2" role="tablist" aria-label="在庫の絞り込み">
        {(
          [
            ["unused", "未使用", unused],
            ["done", "済", onShelf.length - unused],
            ["all", "すべて", onShelf.length],
          ] as const
        ).map(([id, label, count]) => (
          <button
            key={id}
            className={
              use === id
                ? "rounded-full bg-[hsl(14,90%,55%)] px-3 py-1.5 text-xs font-bold text-white"
                : "rounded-full bg-white/10 px-3 py-1.5 text-xs font-bold text-gray-200 hover:bg-[hsl(14,90%,55%)] hover:text-white"
            }
            type="button"
            role="tab"
            aria-selected={use === id}
            onClick={() => setUse(id)}
          >
            {label} {count}
          </button>
        ))}
      </div>
      {error ? (
        <p className="relative mx-auto mt-4 max-w-3xl text-sm text-[#ffb4a8]" role="alert">
          {error}
        </p>
      ) : null}
      <div className="relative mx-auto mt-8 flex max-w-3xl flex-col gap-3">
        {ready ? null : <p className="text-center text-sm text-gray-400">読み込み中です。</p>}
        {ready && posts.length === 0 && !error ? <p className="text-center text-sm text-gray-400">まだ在庫がありません。</p> : null}
        {posts.length > 0 && visible.length === 0 ? (
          <p className="text-center text-sm text-gray-400">{use === "done" ? "済の投稿はまだありません。" : "未使用の投稿はありません。"}</p>
        ) : null}
        {visible.map((post, index) => {
          const tone = tones[index % tones.length];
          const open = openId === post.id;
          const images = post.images ?? [];
          const shots = post.shots ?? [];
          const storedIndex = shots.findIndex((shot) => shot.stored);
          const thumb = images[0];
          const shotThumb = storedIndex >= 0 ? `/api/studio/stock/${post.id}/image/${storedIndex}` : "";
          return (
            <article key={post.id} className={`overflow-hidden rounded-2xl border-2 ${tone.border} ${tone.bg} transition hover:-translate-y-0.5`}>
              <div className="flex items-center gap-4 p-4 sm:p-5">
                <button
                  className={`h-14 w-14 shrink-0 overflow-hidden rounded-full border bg-white/5 ${tone.ring}`}
                  type="button"
                  aria-expanded={open}
                  aria-label={open ? "閉じる" : "開く"}
                  onClick={() => setOpenId(open ? "" : post.id)}
                >
                  {thumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={thumb.src} alt="" className="h-full w-full object-cover" />
                  ) : shotThumb ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={shotThumb} alt="" className="h-full w-full object-cover" />
                  ) : (
                    <span className="block h-full w-full" />
                  )}
                </button>
                <div className="min-w-0 flex-1">
                  <button className="block w-full text-left" type="button" aria-expanded={open} onClick={() => setOpenId(open ? "" : post.id)}>
                    <span className="mb-1 flex items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-[10px] font-black ${tone.badge}`}>{post.copiedAt ? "済" : "未使用"}</span>
                      <span className="text-[11px] text-gray-400">
                        {post.chars ?? post.text.length}字で作成
                        {post.model ? ` · ${post.model}` : ""}
                        {images.length ? ` · 画像${images.length}` : shots.length ? ` · 画像${shots.length}` : ""}
                        {post.createdAt ? ` · ${stamp(post.createdAt)}` : ""}
                      </span>
                    </span>
                    <span className={`block text-base leading-6 font-black sm:text-lg ${tone.title}`}>{preview(post.text)}</span>
                  </button>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button className="rounded-full bg-white px-3 py-1.5 text-xs font-black text-[#11121d]" type="button" onClick={() => void copyPost(post)}>
                      {copiedId === post.id ? "コピーしました" : "本文をコピー"}
                    </button>
                    <button
                      className="rounded-full border border-white/20 px-3 py-1.5 text-xs font-bold text-gray-200"
                      type="button"
                      onClick={() => setOpenId(open ? "" : post.id)}
                    >
                      {open ? "閉じる" : "中身を見る"}
                    </button>
                  </div>
                </div>
                <button
                  className={`hidden text-2xl sm:block ${tone.title}`}
                  type="button"
                  aria-label={open ? "閉じる" : "開く"}
                  onClick={() => setOpenId(open ? "" : post.id)}
                >
                  {open ? "×" : "→"}
                </button>
              </div>
              {open ? (
                <div className="border-t border-white/10 px-4 py-5 sm:px-5">
                  <p className="text-[11px] font-bold tracking-[0.18em] text-gray-400 uppercase">英語</p>
                  <pre className="mt-2 whitespace-pre-wrap font-sans text-[16px] leading-7 text-gray-100">{post.text}</pre>
                  {post.gloss ? (
                    <>
                      <p className="mt-6 text-[11px] font-bold tracking-[0.18em] text-gray-400 uppercase">日本語</p>
                      <p className="mt-2 whitespace-pre-wrap text-[15px] leading-7 text-gray-200">{post.gloss}</p>
                    </>
                  ) : null}
                  {images.length > 0 ? (
                    <>
                      <p className="mt-6 text-[11px] font-bold tracking-[0.18em] text-gray-400 uppercase">画像</p>
                      <div className="mt-2 grid gap-3 sm:grid-cols-2">
                        {images.map((image) => (
                          <figure key={image.src} className="overflow-hidden rounded-xl bg-black/30">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img src={image.src} alt={image.alt ?? ""} className="max-h-80 w-full object-contain" />
                            {image.alt ? <figcaption className="px-3 py-2 text-[13px] leading-5 text-gray-400">{image.alt}</figcaption> : null}
                          </figure>
                        ))}
                      </div>
                    </>
                  ) : null}
                  {shots.length > 0 ? (
                    <>
                      <p className="mt-6 text-[11px] font-bold tracking-[0.18em] text-gray-400 uppercase">画像</p>
                      <div className="mt-2 grid gap-3 sm:grid-cols-2">
                        {shots.map((shot, shotIndex) => (
                          <figure key={`${post.id}-${shotIndex}`} className="overflow-hidden rounded-xl bg-black/30">
                            {shot.stored ? (
                              // eslint-disable-next-line @next/next/no-img-element
                              <img src={`/api/studio/stock/${post.id}/image/${shotIndex}`} alt={shot.brief} className="max-h-80 w-full object-contain" />
                            ) : (
                              <p className="px-3 py-6 text-sm text-gray-400">画像は未生成</p>
                            )}
                            <figcaption className="px-3 py-2 text-[13px] leading-5 text-gray-400">{shot.brief}</figcaption>
                          </figure>
                        ))}
                      </div>
                    </>
                  ) : null}
                  {post.facts ? (
                    <>
                      <p className="mt-6 text-[11px] font-bold tracking-[0.18em] text-gray-400 uppercase">事実</p>
                      <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-black/30 p-4 font-sans text-[14px] leading-6 text-gray-200">{post.facts}</pre>
                    </>
                  ) : null}
                  {post.hooks && post.hooks.length > 0 ? (
                    <>
                      <p className="mt-6 text-[11px] font-bold tracking-[0.18em] text-gray-400 uppercase">書き出し</p>
                      <ul className="mt-2 list-disc pl-5 text-[14px] leading-6 text-gray-200">
                        {post.hooks.map((hook) => (
                          <li key={hook}>{hook}</li>
                        ))}
                      </ul>
                    </>
                  ) : null}
                  {post.points ? (
                    <>
                      <p className="mt-6 text-[11px] font-bold tracking-[0.18em] text-gray-400 uppercase">ポイント</p>
                      <pre className="mt-2 whitespace-pre-wrap rounded-xl bg-black/30 p-4 font-sans text-[14px] leading-6 text-gray-200">{post.points}</pre>
                    </>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}
