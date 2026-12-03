"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { OverseasBoard } from "@/components/OverseasBoard";
import { publicHref } from "@/lib/hosting";
import type { Locale } from "@/lib/locale";
import {
  ALL_SHELF,
  filterByUse,
  isSourceLane,
  laneCount,
  postsOnShelf,
  replyShelfNote,
  resolveGenre,
  shelfChoices,
  shelfNote,
  shelfTitle,
  storyLanes,
  type StockUse,
  type StoryLaneId,
} from "@/lib/studio/story-stock";
import type { OverseasPost } from "@/lib/studio/overseas-rules";
import type { StockPost } from "@/lib/studio/types";

function stockEndpoint(path = ""): string {
  return publicHref(`/api/studio/stock${path}`);
}

export function StoryStock({ locale, initialGenre }: { locale: Locale; initialGenre?: string }) {
  const router = useRouter();
  const initial = resolveGenre(initialGenre);
  const [lane, setLane] = useState<StoryLaneId>(initial.lane);
  const [shelf, setShelf] = useState(initial.shelf);
  const [use, setUse] = useState<StockUse>("unused");
  const [posts, setPosts] = useState<StockPost[]>([]);
  const [overseas, setOverseas] = useState<OverseasPost[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState("");

  useEffect(() => {
    let cancelled = false;
    fetch(stockEndpoint())
      .then(async (response) => {
        if (!response.ok || cancelled) return;
        const payload = (await response.json()) as { posts?: StockPost[] };
        if (!cancelled) setPosts(payload.posts ?? []);
      })
      .catch(() => {
        if (!cancelled) setError("在庫を読めませんでした。");
      });
    fetch(publicHref("/api/studio/overseas"))
      .then(async (response) => {
        if (!response.ok || cancelled) return;
        const payload = (await response.json()) as { posts?: OverseasPost[] };
        if (!cancelled) setOverseas(payload.posts ?? []);
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  function openGenre(nextLane: StoryLaneId, nextShelf: string) {
    setLane(nextLane);
    setShelf(nextShelf);
    setUse("unused");
    setError("");
    if (nextLane === "reply") {
      router.replace(`/${locale}/members/x/stock/ask`, { scroll: false });
      return;
    }
    const genre = nextShelf === ALL_SHELF ? nextLane : nextShelf;
    router.replace(`/${locale}/members/x/stock?genre=${genre}`, { scroll: false });
  }

  const choices = shelfChoices(lane);
  const title = shelfTitle(lane, shelf);
  const replyLane = lane === "reply";
  const note = replyLane ? replyShelfNote(locale) : shelfNote(lane, shelf);
  const source = isSourceLane(lane);
  const useLabel =
    locale === "ja"
      ? { unused: "未使用", done: "済", all: "すべて", group: "使用" }
      : { unused: "Unused", done: "Done", all: "All", group: "Use" };
  const onShelf = useMemo(() => postsOnShelf(posts, lane, shelf), [posts, lane, shelf]);
  const visible = useMemo(() => filterByUse(onShelf, use), [onShelf, use]);
  const unusedCount = replyLane ? overseas.length : onShelf.filter((post) => !post.copiedAt).length;
  const doneCount = replyLane ? 0 : onShelf.length - unusedCount;
  const allCount = replyLane ? overseas.length : onShelf.length;

  async function placeDraft() {
    setBusy(true);
    setError("");
    try {
      const response = await fetch(stockEndpoint(), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: draft, lane, shelf }),
      });
      const payload = (await response.json()) as { posts?: StockPost[]; error?: string };
      if (!response.ok) throw new Error(payload.error || "置けませんでした。");
      setPosts(payload.posts ?? []);
      setDraft("");
      setUse("unused");
    } catch (err) {
      setError(err instanceof Error ? err.message : "置けませんでした。");
    } finally {
      setBusy(false);
    }
  }

  async function copyPost(post: StockPost) {
    setError("");
    try {
      await navigator.clipboard.writeText(post.text);
    } catch {
      setError("コピーできませんでした。");
      return;
    }
    setCopied(post.id);
    window.setTimeout(() => setCopied(""), 1600);
    const response = await fetch(stockEndpoint(`/${post.id}/copied`), { method: "POST" });
    const payload = (await response.json()) as { post?: StockPost; error?: string };
    if (!response.ok || !payload.post) {
      setError(payload.error || "済を付けられませんでした。");
      return;
    }
    const updated = payload.post;
    setPosts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }

  return (
    <div>
      <section className="story-stock">
        <p className="story-kicker">Story stock</p>
        <div className="story-row" role="tablist" aria-label="棚">
          {storyLanes.map((item) => {
            const count =
              item.id === "reply"
                ? overseas.length
                : item.id === "viral"
                  ? overseas.filter((post) => post.likes >= 50_000).length
                  : laneCount(posts, item.id);
            const active = item.id === lane;
            return (
              <button
                key={item.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={active ? "story-chip story-chip-on" : "story-chip"}
                onClick={() => openGenre(item.id, item.id === "story" ? "patriot" : ALL_SHELF)}
              >
                {item.label} <span className="story-count">{count}</span>
              </button>
            );
          })}
        </div>
        <h2 className="story-title">
          {locale === "en" && replyLane ? (
            <>
              Reply <span>stock</span>
            </>
          ) : (
            <>
              投稿在庫の<span>{title}</span>
            </>
          )}
        </h2>
        <p className="story-note">{note}</p>
        <div className="story-row" role="tablist" aria-label={title}>
          {choices.map((choice) => {
            const count = source
              ? lane === "viral"
                ? overseas.filter((post) => post.likes >= 50_000).length
                : overseas.length
              : postsOnShelf(posts, lane, choice.id).length;
            const active = choice.id === shelf;
            return (
              <button
                key={choice.id}
                type="button"
                role="tab"
                aria-selected={active}
                className={active ? "story-chip story-chip-hot" : "story-chip"}
                onClick={() => openGenre(lane, choice.id)}
              >
                {locale === "en" && choice.label === "すべて" ? "All" : choice.label}{" "}
                <span className="story-count">{count}</span>
              </button>
            );
          })}
        </div>
        {source && !replyLane ? null : (
          <div className="story-row story-use" role="tablist" aria-label={useLabel.group}>
            <button
              type="button"
              className={use === "unused" ? "story-use-btn story-use-on" : "story-use-btn"}
              aria-pressed={use === "unused"}
              onClick={() => setUse("unused")}
            >
              {useLabel.unused} {unusedCount}
            </button>
            <button
              type="button"
              className={use === "done" ? "story-use-btn story-use-on" : "story-use-btn"}
              aria-pressed={use === "done"}
              onClick={() => setUse("done")}
            >
              {useLabel.done} {doneCount}
            </button>
            <button
              type="button"
              className={use === "all" ? "story-use-btn story-use-on" : "story-use-btn"}
              aria-pressed={use === "all"}
              onClick={() => setUse("all")}
            >
              {useLabel.all} {allCount}
            </button>
          </div>
        )}
      </section>

      {source ? (
        <OverseasBoard
          locale={locale}
          minLikes={lane === "viral" ? 50_000 : 0}
          use={replyLane ? use : "all"}
          onUpdated={(next) => {
            setOverseas(next);
            setUse("unused");
          }}
        />
      ) : (
        <div className="mt-6">
          {error ? (
            <p className="text-sm text-accent" role="alert">
              {error}
            </p>
          ) : null}
          {copied ? (
            <p className="text-sm text-muted" role="status">
              コピーしました
            </p>
          ) : null}
          {visible.length === 0 ? <p className="text-sm text-muted">この棚にはまだありません。</p> : null}
          <div className="mt-3 flex flex-col gap-3">
            {visible.map((post) => (
              <article
                key={post.id}
                className={`rounded-2xl border border-line bg-card p-5 ${post.copiedAt ? "opacity-70" : ""}`}
              >
                <p className="font-sans text-[12px] tracking-[0.14em] uppercase text-accent">
                  {title}
                  {post.copiedAt ? (
                    <span className="ml-2 rounded-full bg-ink px-2 py-0.5 text-[11px] text-paper">済</span>
                  ) : null}
                </p>
                <pre className="mt-3 whitespace-pre-wrap font-sans text-[16px] leading-7">{post.text}</pre>
                {post.gloss ? <p className="mt-3 text-sm leading-6 text-muted">{post.gloss}</p> : null}
                <button className="open-btn mt-4 px-5" type="button" onClick={() => copyPost(post)}>
                  {copied === post.id ? "コピーしました" : "本文をコピー"}
                </button>
              </article>
            ))}
          </div>
          {shelf === ALL_SHELF ? null : (
            <form
              className="mt-6"
              onSubmit={(event) => {
                event.preventDefault();
                void placeDraft();
              }}
            >
              <label className="text-sm text-muted" htmlFor="story-draft">
                この棚に置く
              </label>
              <textarea
                id="story-draft"
                className="mt-2 min-h-28 w-full rounded-2xl border border-line bg-card p-4 text-[15px] leading-7 outline-none focus:border-ink"
                value={draft}
                onChange={(event) => setDraft(event.target.value)}
                placeholder="下書きを貼る"
              />
              <button className="open-btn mt-3 px-5" type="submit" disabled={busy || draft.trim().length === 0}>
                {busy ? "置いています…" : "在庫に置く"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
