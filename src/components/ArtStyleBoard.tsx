"use client";

import { useMemo, useState } from "react";
import { artStyleGroups, type ArtStyle } from "@/lib/art-styles";

export function ArtStyleBoard() {
  const [query, setQuery] = useState("");
  const [copied, setCopied] = useState("");
  const groups = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return artStyleGroups;
    return artStyleGroups
      .map((group) => ({
        ...group,
        items: group.items.filter((item) => `${item.ja} ${item.en} ${item.note}`.toLowerCase().includes(needle)),
      }))
      .filter((group) => group.items.length > 0);
  }, [query]);

  async function copyStyle(item: ArtStyle) {
    try {
      await navigator.clipboard.writeText(`${item.ja}, ${item.en}`);
      setCopied(item.id);
      window.setTimeout(() => setCopied((current) => (current === item.id ? "" : current)), 1600);
    } catch {
      setCopied("");
    }
  }

  return (
    <div>
      <label className="block max-w-md">
        <span className="sr-only">画風を探す</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="名前で探す"
          className="min-h-11 w-full rounded-full border border-white/15 bg-white/5 px-4 text-[15px] outline-none focus:border-accent"
        />
      </label>
      {groups.length === 0 ? <p className="mt-8 text-muted">該当する画風がありません。</p> : null}
      {groups.map((group) => (
        <section key={group.id} className="mt-8">
          <h2 className="font-sans text-[13px] font-bold tracking-[0.16em] text-accent uppercase">{group.title}</h2>
          <ul className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {group.items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => void copyStyle(item)}
                  className="flex h-full w-full flex-col rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-3 text-left transition hover:border-accent"
                >
                  <span className="text-[16px] font-bold">{item.ja}</span>
                  <span className="mt-0.5 text-[13px] text-muted">{item.en}</span>
                  <span className="mt-2 text-[14px] leading-6 text-white/80">{item.note}</span>
                  <span className="mt-3 text-[12px] font-bold tracking-[0.08em] text-accent">
                    {copied === item.id ? "コピーしました" : "コピー"}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
