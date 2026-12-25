"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { AgentStockCard } from "@/components/AgentStockCard";
import { OverseasBoard } from "@/components/OverseasBoard";
import { StockPostCard } from "@/components/StockPostCard";
import { VideoStockCard, videoCardCopyText } from "@/components/VideoStockCard";
import { publicHref } from "@/lib/hosting";
import type { Locale } from "@/lib/locale";
import {
  ALL_CATEGORY,
  categoryFolders,
  knownCategoryChoices,
  postsInCategory,
} from "@/lib/studio/stock-categories";
import { postCopied, postText } from "@/lib/studio/stock-post";
import { sortVideoPosts } from "@/lib/studio/stock-video";
import { groupTrendPosts, isTrendPost, TREND_MOVE_VALUE, trendPosts } from "@/lib/studio/stock-trend";
import {
  ALL_SHELF,
  filterByUse,
  isAgentLane,
  isSourceLane,
  laneCount,
  postsOnShelf,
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
  const [category, setCategory] = useState(ALL_CATEGORY);
  const [legacyOpen, setLegacyOpen] = useState(false);
  const [trendOpen, setTrendOpen] = useState(false);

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
    setCategory(ALL_CATEGORY);
    setTrendOpen(false);
    setUse("unused");
    setError("");
    const genre = nextShelf === ALL_SHELF ? nextLane : nextShelf;
    const href =
      nextLane === "video" && nextShelf === ALL_SHELF
        ? `/${locale}/members/x/stock/video`
        : `/${locale}/members/x/stock?genre=${genre}`;
    router.replace(href, { scroll: false });
  }

  const choices = shelfChoices(lane);
  const title = shelfTitle(lane, shelf);
  const note = shelfNote(lane, shelf);
  const source = isSourceLane(lane);
  const folders = useMemo(() => categoryFolders(posts), [posts]);
  const categoryChoices = useMemo(() => knownCategoryChoices(posts), [posts]);
  const trendShelfPosts = useMemo(() => trendPosts(posts), [posts]);
  const onShelf = useMemo(() => {
    if (trendOpen) return trendShelfPosts;
    if (category !== ALL_CATEGORY) return postsInCategory(posts, category);
    if (legacyOpen || isAgentLane(lane)) return postsOnShelf(posts, lane, shelf);
    return posts;
  }, [posts, lane, shelf, category, legacyOpen, trendOpen, trendShelfPosts]);
  const visible = useMemo(() => {
    const filtered = filterByUse(onShelf, use);
    return lane === "video" && category === ALL_CATEGORY && !trendOpen ? sortVideoPosts(filtered) : filtered;
  }, [onShelf, use, lane, category, trendOpen]);
  const trendGroups = useMemo(() => (trendOpen ? groupTrendPosts(visible) : []), [trendOpen, visible]);
  const unusedCount = onShelf.filter((post) => !postCopied(post)).length;
  const doneCount = onShelf.length - unusedCount;
  const storyFolders = folders.filter((folder) => folder.group === "story");
  const shortFolders = folders.filter((folder) => folder.group === "short");
  const otherFolders = folders.filter((folder) => folder.group === "other");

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
      await navigator.clipboard.writeText(post.lane === "video" ? videoCardCopyText(post) : postText(post));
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

  async function movePost(post: StockPost, nextCategory: string) {
    setError("");
    const leavingTrend = isTrendPost(post) && nextCategory !== TREND_MOVE_VALUE;
    const body =
      nextCategory === TREND_MOVE_VALUE
        ? { shelf: "trend", isTrend: true }
        : {
            category: nextCategory,
            ...(leavingTrend
              ? { isTrend: false, isTrendSchedule: false, shelf: post.shelf === "trend" ? null : post.shelf }
              : {}),
          };
    const response = await fetch(stockEndpoint(`/${post.id}`), {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    const payload = (await response.json()) as { post?: StockPost; error?: string };
    if (!response.ok || !payload.post) {
      setError(payload.error || "カテゴリを移せませんでした。");
      return;
    }
    const updated = payload.post;
    setPosts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
  }

  return (
    <div>
      <section className="story-stock">
        <p className="story-kicker">Story stock</p>
        <div className="story-folders">
          <div className="story-row" role="tablist" aria-label="推奨">
            <button
              type="button"
              role="tab"
              aria-selected={trendOpen}
              className={trendOpen ? "story-chip story-chip-trend story-chip-on" : "story-chip story-chip-trend"}
              onClick={() => {
                setTrendOpen(true);
                setCategory(ALL_CATEGORY);
                setLane("story");
                setShelf("patriot");
                setLegacyOpen(false);
                setUse("unused");
                router.replace(`/${locale}/members/x/stock`, { scroll: false });
              }}
            >
              推奨 <span className="story-count">{trendShelfPosts.length}</span>
            </button>
          </div>
          <div className="story-row" role="tablist" aria-label="カテゴリ">
            <button
              type="button"
              role="tab"
              aria-selected={category === ALL_CATEGORY && !trendOpen && !source && !isAgentLane(lane)}
              className={
                category === ALL_CATEGORY && !trendOpen && !source && !isAgentLane(lane)
                  ? "story-chip story-chip-on"
                  : "story-chip"
              }
                onClick={() => {
                  setCategory(ALL_CATEGORY);
                  setTrendOpen(false);
                  setLane("story");
                  setShelf("patriot");
                  setLegacyOpen(false);
                  router.replace(`/${locale}/members/x/stock`, { scroll: false });
                }}
            >
              すべて <span className="story-count">{posts.length}</span>
            </button>
          </div>
          <p className="story-group">長文ストーリー系</p>
          <div className="story-row" role="tablist" aria-label="長文ストーリー系">
            {storyFolders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                role="tab"
                aria-selected={!trendOpen && category === folder.id}
                className={!trendOpen && category === folder.id ? "story-chip story-chip-hot" : "story-chip"}
                onClick={() => {
                  setCategory(folder.id);
                  setTrendOpen(false);
                  setLane("story");
                  setShelf("patriot");
                  setLegacyOpen(false);
                  router.replace(`/${locale}/members/x/stock`, { scroll: false });
                }}
              >
                {folder.label} <span className="story-count">{folder.count}</span>
              </button>
            ))}
          </div>
          <p className="story-group">短文・引用バズ系</p>
          <div className="story-row" role="tablist" aria-label="短文・引用バズ系">
            {shortFolders.map((folder) => (
              <button
                key={folder.id}
                type="button"
                role="tab"
                aria-selected={!trendOpen && category === folder.id}
                className={!trendOpen && category === folder.id ? "story-chip story-chip-hot" : "story-chip"}
                onClick={() => {
                  setCategory(folder.id);
                  setTrendOpen(false);
                  setLane("story");
                  setShelf("patriot");
                  setLegacyOpen(false);
                  router.replace(`/${locale}/members/x/stock`, { scroll: false });
                }}
              >
                {folder.label} <span className="story-count">{folder.count}</span>
              </button>
            ))}
          </div>
          {otherFolders.length > 0 ? (
            <>
              <p className="story-group">その他</p>
              <div className="story-row" role="tablist" aria-label="その他のカテゴリ">
                {otherFolders.map((folder) => (
                  <button
                    key={folder.id}
                    type="button"
                    role="tab"
                    aria-selected={!trendOpen && category === folder.id}
                    className={!trendOpen && category === folder.id ? "story-chip story-chip-hot" : "story-chip"}
                    onClick={() => {
                      setCategory(folder.id);
                      setTrendOpen(false);
                      setLane("story");
                      setShelf("patriot");
                      setLegacyOpen(false);
                      router.replace(`/${locale}/members/x/stock`, { scroll: false });
                    }}
                  >
                    {folder.label} <span className="story-count">{folder.count}</span>
                  </button>
                ))}
              </div>
            </>
          ) : null}
        </div>
        <h2 className="story-title">
          {trendOpen ? (
            <span>推奨スケジュール</span>
          ) : (
            <>
              投稿在庫の
              <span>
                {source || isAgentLane(lane) || legacyOpen
                  ? title
                  : category === ALL_CATEGORY
                    ? "すべて"
                    : category}
              </span>
            </>
          )}
        </h2>
        <p className="story-note">
          {trendOpen
            ? "投稿する日付・時刻・順番の早い順です。上からコピーしてXへ出せます。"
            : source || isAgentLane(lane)
              ? note
              : category === ALL_CATEGORY
                ? "カテゴリごとに分かれています。コピーすると済が付きます。引用バズは引用元のXポストを開けます。"
                : "このカテゴリの在庫です。コピーすると済が付きます。引用バズは引用元のXポストを開けます。"}
        </p>
        <details
          className="story-legacy"
          open={legacyOpen || source || isAgentLane(lane)}
          onToggle={(event) => setLegacyOpen(event.currentTarget.open)}
        >
          <summary>これまでの棚（物語・返信・ブックマークなど）</summary>
          <div className="story-row" role="tablist" aria-label="棚">
            {storyLanes.map((item) => {
              const count =
                item.id === "reply"
                  ? overseas.length
                  : item.id === "viral"
                    ? overseas.filter((post) => post.likes >= 50_000).length
                    : laneCount(posts, item.id);
              const active = item.id === lane && (source || isAgentLane(lane) || legacyOpen);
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
          {source || isAgentLane(lane) || lane !== "story" ? (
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
                    {choice.label} <span className="story-count">{count}</span>
                  </button>
                );
              })}
            </div>
          ) : null}
        </details>
        {source ? null : (
          <div className="story-row story-use" role="tablist" aria-label="使用">
            <button
              type="button"
              className={use === "unused" ? "story-use-btn story-use-on" : "story-use-btn"}
              aria-pressed={use === "unused"}
              onClick={() => setUse("unused")}
            >
              未使用 {unusedCount}
            </button>
            <button
              type="button"
              className={use === "done" ? "story-use-btn story-use-on" : "story-use-btn"}
              aria-pressed={use === "done"}
              onClick={() => setUse("done")}
            >
              済 {doneCount}
            </button>
            <button
              type="button"
              className={use === "all" ? "story-use-btn story-use-on" : "story-use-btn"}
              aria-pressed={use === "all"}
              onClick={() => setUse("all")}
            >
              すべて {onShelf.length}
            </button>
          </div>
        )}
      </section>

      {source ? (
        <OverseasBoard locale={locale} minLikes={lane === "viral" ? 50_000 : 0} />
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
          {visible.length === 0 ? (
            <p className="text-sm text-muted">
              {use === "unused"
                ? trendOpen
                  ? "推奨の未使用はありません。"
                  : category === ALL_CATEGORY
                    ? "未使用の投稿はありません。"
                    : "このカテゴリの未使用はありません。"
                : trendOpen
                  ? "推奨にはまだありません。"
                  : category === ALL_CATEGORY
                    ? "この棚にはまだありません。"
                    : "このカテゴリにはまだありません。"}
            </p>
          ) : null}
          {trendOpen ? (
            <div className="mt-3 flex flex-col gap-6">
              {trendGroups.map((group) => (
                <section key={group.dateKey || group.dateLabel}>
                  <h3 className="mb-3 text-left text-sm font-bold tracking-[0.08em] text-muted">{group.dateLabel}</h3>
                  <div className="flex flex-col gap-3">
                    {group.posts.map((post) => (
                      <StockPostCard
                        key={post.id}
                        post={post}
                        copied={copied === post.id}
                        categories={categoryChoices}
                        trendShelf
                        onCopy={() => copyPost(post)}
                        onMove={(nextCategory) => void movePost(post, nextCategory)}
                        onMoveTrend={() => void movePost(post, TREND_MOVE_VALUE)}
                        onLeaveTrend={() => void movePost(post, post.category?.trim() || "")}
                      />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className="mt-3 flex flex-col gap-3">
              {visible.map((post) =>
                lane === "video" && category === ALL_CATEGORY ? (
                  <VideoStockCard
                    key={post.id}
                    post={post}
                    title={title}
                    copied={copied === post.id}
                    onCopy={() => copyPost(post)}
                  />
                ) : isAgentLane(lane) && category === ALL_CATEGORY ? (
                  <AgentStockCard
                    key={post.id}
                    post={post}
                    title={title}
                    copied={copied === post.id}
                    onCopy={() => copyPost(post)}
                  />
                ) : (
                  <StockPostCard
                    key={post.id}
                    post={post}
                    copied={copied === post.id}
                    categories={categoryChoices}
                    onCopy={() => copyPost(post)}
                    onMove={(nextCategory) => void movePost(post, nextCategory)}
                    onMoveTrend={() => void movePost(post, TREND_MOVE_VALUE)}
                    onLeaveTrend={() => void movePost(post, post.category?.trim() || "")}
                  />
                ),
              )}
            </div>
          )}
          {trendOpen || shelf === ALL_SHELF || isAgentLane(lane) ? null : (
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
