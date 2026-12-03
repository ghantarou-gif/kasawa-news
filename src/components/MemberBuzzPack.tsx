"use client";

import { useMemo, useRef, useState } from "react";
import {
  buildDraftPrompt,
  buildTranslatePrompt,
  defaultAxis,
  fetchPack,
  mergePack,
  packHtmlName,
  packJsonName,
  readBuzzInput,
  renderBuzzHtml,
  type BuzzPack,
  type RecorderFile,
} from "@/lib/buzz-pack";
import type { Locale } from "@/lib/locale";

const copy = {
  ja: {
    steps: "使い方",
    step1: "拡張機能を入れる",
    step1Body:
      "ZIPを解凍し、Edgeなら edge://extensions/ 、Chromeなら chrome://extensions/ を開く。開発者モードをオンにして「展開して読み込み」で、解凍したフォルダを選ぶ。",
    download: "拡張機能をダウンロード",
    step2: "ポストIDを集める",
    step2Body:
      "Xを開くと右下に枠が出る。おすすめ、検索、プロフィールなどをスクロールして「保存」を押す。いま見ているタイムラインのIDだけがJSONになる。広告は入らない。",
    step3: "本文・画像・動画を取る",
    step3Body:
      "保存したJSONをここに置く。fxtwitterで本文、画像、動画、引用を取る。失敗したIDだけ syndication に切り替える。リプ本文はこの2つからは取れない。",
    file: "IDのJSON",
    axis: "自分の投稿の軸",
    fetch: "取得する",
    fetching: "取得中",
    cancel: "止める",
    emptyFile: "IDの入ったJSONを選んでください。",
    badFile: "このJSONは読めません。拡張機能の保存ファイルを選んでください。",
    loadedPack: "取得済みのパックを開きました。翻訳済みなら、そのままで確認できます。",
    step4: "確認用HTMLと、AIに渡すJSON",
    step4Body:
      "HTMLは自分で見る用。JSONはGeminiやClaudeに渡す用。指示文をコピーして、JSONファイルと一緒に渡すと、日本語訳と「合いそう」の印が返ってきます。",
    html: "HTMLを保存",
    json: "JSONを保存",
    prompt: "翻訳と選別の指示をコピー",
    paste: "返ってきたJSON",
    apply: "反映する",
    applied: "翻訳と選別を反映しました。",
    badPaste: "buzz-pack のJSONとして読めませんでした。",
    step5: "投稿を作る",
    step5Body:
      "合いそうと印の付いたネタで、投稿用の指示をコピーする。元の言い回しはコピーさせない。ブラウザ版の記憶はCLIには入っていないので、軸はこのページの文が代わりになる。",
    draft: "投稿用の指示をコピー",
    buzz: "構文メーカーを開く",
    step6: "画像と動画",
    step6Body:
      "他人のポストに付いていた画像や動画は、確認用です。画像はPDかCCを探す。動画は元の映像を探し、必要な部分を切って、字幕は自分で付ける。",
    count: "件",
    failed: "取得できず",
    fit: "合いそう",
    all: "すべて",
    misses: "見送り",
    more: "すべて表示",
    less: "閉じる",
    pending: "日本語訳はまだ",
    quote: "引用",
    parent: "返信先",
    replies: "リプ",
    open: "元ポスト",
    reviewOnly: "確認用",
    copied: "コピーしました",
    copyFailed: "コピーできませんでした",
    none: "まだありません。",
  },
  en: {
    steps: "How to use it",
    step1: "Install the extension",
    step1Body:
      "Unzip the file. Open edge://extensions/ or chrome://extensions/, turn on Developer mode, and choose Load unpacked on the unzipped folder.",
    download: "Download the extension",
    step2: "Collect post IDs",
    step2Body:
      "On X, a box sits at the bottom right. Scroll a timeline and press Save. The JSON holds only the IDs on that timeline. Ads are skipped.",
    step3: "Fetch text, images, and video",
    step3Body:
      "Drop the saved JSON here. fxtwitter supplies the text, images, video, and quotes. Syndication is the fallback. Reply text is not available from either one.",
    file: "ID JSON",
    axis: "What you post about",
    fetch: "Fetch",
    fetching: "Fetching",
    cancel: "Stop",
    emptyFile: "Choose a JSON file that contains IDs.",
    badFile: "This JSON could not be read. Choose a file saved by the extension.",
    loadedPack: "Opened a pack that was already fetched. If it includes translations, you can review it now.",
    step4: "Review HTML, and JSON for an AI",
    step4Body:
      "HTML is for you. JSON is for Gemini or Claude. Copy the instruction and send it with the JSON file to get translations and a fit mark.",
    html: "Save HTML",
    json: "Save JSON",
    prompt: "Copy the translate-and-pick instruction",
    paste: "Returned JSON",
    apply: "Apply",
    applied: "Translations and picks are applied.",
    badPaste: "That text is not a buzz-pack JSON.",
    step5: "Write the posts",
    step5Body:
      "Copy a drafting instruction from the posts marked as a fit. It tells the model to keep the facts and rewrite the wording. A CLI session does not have the browser chat's memory, so the axis above is the brief.",
    draft: "Copy the drafting instruction",
    buzz: "Open the syntax tool",
    step6: "Images and video",
    step6Body:
      "Images and video on the source posts are for review. Look for PD or CC images. For video, find the original, clip the part you need, and add your own subtitles.",
    count: "",
    failed: "Failed",
    fit: "Fit",
    all: "All",
    misses: "Skip",
    more: "Show all",
    less: "Show less",
    pending: "No translation yet",
    quote: "Quote",
    parent: "Replying to",
    replies: "Reply",
    open: "Original",
    reviewOnly: "Review",
    copied: "Copied",
    copyFailed: "Could not copy",
    none: "Nothing yet.",
  },
} as const;

function download(name: string, text: string, type: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type }));
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 2000);
}

function MediaRow({ media }: { media: BuzzPack["posts"][number]["media"] }) {
  if (!media.length) return null;
  return (
    <div className="mt-3 grid gap-2">
      {media.map((item) =>
        item.type === "image" ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={item.url} src={item.url} alt="" className="max-h-64 w-full rounded-xl object-contain" />
        ) : (
          <video
            key={item.url}
            className="max-h-64 w-full rounded-xl bg-ink"
            controls
            preload="none"
            poster={item.thumbnail}
            src={item.url}
          />
        ),
      )}
    </div>
  );
}

export function MemberBuzzPack({
  locale,
  zipHref,
  buzzHref,
}: {
  locale: Locale;
  zipHref: string;
  buzzHref: string;
}) {
  const ui = copy[locale];
  const [fileName, setFileName] = useState("");
  const [recorder, setRecorder] = useState<RecorderFile | null>(null);
  const [axis, setAxis] = useState(defaultAxis(locale));
  const [pack, setPack] = useState<BuzzPack | null>(null);
  const [busy, setBusy] = useState(false);
  const [progress, setProgress] = useState({ done: 0, total: 0 });
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState<"all" | "pick" | "skip">("all");
  const [expanded, setExpanded] = useState(false);
  const [paste, setPaste] = useState("");
  const abortRef = useRef<AbortController | null>(null);

  const visible = useMemo(() => {
    const posts = pack?.posts ?? [];
    if (filter === "pick") return posts.filter((post) => post.fit?.pick);
    if (filter === "skip") return posts.filter((post) => post.fit && !post.fit.pick);
    return posts;
  }, [filter, pack]);
  const shown = expanded ? visible : visible.slice(0, 8);
  const failed = pack?.posts.filter((post) => post.error).length ?? 0;
  const picks = pack?.posts.filter((post) => post.fit?.pick).length ?? 0;

  function flash(text: string) {
    setMessage(text);
  }

  async function onCopy(text: string) {
    try {
      await navigator.clipboard.writeText(text);
      flash(ui.copied);
    } catch {
      flash(ui.copyFailed);
    }
  }

  async function onFile(file: File | undefined) {
    if (!file) return;
    setFileName(file.name);
    setPack(null);
    setRecorder(null);
    const text = await file.text();
    const parsed = readBuzzInput(text, locale);
    if (!parsed) {
      flash(ui.badFile);
      return;
    }
    if (parsed.kind === "pack") {
      setPack(parsed.pack);
      setAxis(parsed.pack.axis || defaultAxis(locale));
      flash(ui.loadedPack);
      return;
    }
    setRecorder(parsed.file);
    flash(`${parsed.file.ids.length}${ui.count ? ui.count : " IDs"}`);
  }

  async function onFetch() {
    if (!recorder) {
      flash(ui.emptyFile);
      return;
    }
    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setBusy(true);
    setProgress({ done: 0, total: recorder.ids.length });
    flash("");
    try {
      const next = await fetchPack(recorder, {
        axis,
        locale,
        signal: controller.signal,
        onProgress: (done, total) => setProgress({ done, total }),
      });
      setPack(next);
      setFilter("all");
      setExpanded(false);
      const missed = next.posts.filter((post) => post.error).length;
      flash(
        locale === "ja"
          ? `${next.posts.length - missed}件取得、${missed}件失敗`
          : `Fetched ${next.posts.length - missed}, failed ${missed}`,
      );
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return;
      flash(error instanceof Error ? error.message : ui.badFile);
    } finally {
      setBusy(false);
    }
  }

  function onApply() {
    if (!paste.trim()) {
      flash(ui.badPaste);
      return;
    }
    const parsed = readBuzzInput(paste, locale);
    if (!parsed || parsed.kind !== "pack") {
      flash(ui.badPaste);
      return;
    }
    setPack(pack ? mergePack(pack, parsed.pack) : parsed.pack);
    flash(ui.applied);
  }

  return (
    <div className="max-w-3xl">
      <ol className="space-y-8">
        <li>
          <h2 className="font-display text-[1.35rem] tracking-[-0.02em]">1. {ui.step1}</h2>
          <p className="mt-2 text-[15px] leading-7 text-muted">{ui.step1Body}</p>
          <a className="open-btn mt-4 px-5" href={zipHref} download>
            {ui.download}
          </a>
        </li>

        <li>
          <h2 className="font-display text-[1.35rem] tracking-[-0.02em]">2. {ui.step2}</h2>
          <p className="mt-2 text-[15px] leading-7 text-muted">{ui.step2Body}</p>
        </li>

        <li>
          <h2 className="font-display text-[1.35rem] tracking-[-0.02em]">3. {ui.step3}</h2>
          <p className="mt-2 text-[15px] leading-7 text-muted">{ui.step3Body}</p>
          <label className="mt-4 block font-sans text-[13px] text-muted" htmlFor="buzz-file">
            {ui.file}
            {fileName ? ` · ${fileName}` : ""}
          </label>
          <input
            id="buzz-file"
            type="file"
            accept="application/json,.json"
            className="mt-2 block w-full text-[15px]"
            onChange={(event) => void onFile(event.target.files?.[0])}
          />
          <label className="mt-4 block font-sans text-[13px] text-muted" htmlFor="buzz-axis">
            {ui.axis}
          </label>
          <textarea
            id="buzz-axis"
            value={axis}
            onChange={(event) => setAxis(event.target.value)}
            rows={3}
            className="mt-2 w-full rounded-2xl border border-ink bg-card p-4 text-[15px] leading-7 outline-none focus:border-accent"
          />
          <div className="mt-4 flex flex-wrap gap-3">
            <button className="open-btn px-5 disabled:opacity-40" type="button" onClick={() => void onFetch()} disabled={busy || !recorder}>
              {busy ? `${ui.fetching} ${progress.done}/${progress.total}` : ui.fetch}
            </button>
            {busy ? (
              <button className="ghost-btn px-5" type="button" onClick={() => abortRef.current?.abort()}>
                {ui.cancel}
              </button>
            ) : null}
          </div>
        </li>

        <li>
          <h2 className="font-display text-[1.35rem] tracking-[-0.02em]">4. {ui.step4}</h2>
          <p className="mt-2 text-[15px] leading-7 text-muted">{ui.step4Body}</p>
          {pack ? (
            <>
              <p className="mt-4 font-sans text-[13px] text-muted">
                {pack.posts.length}
                {ui.count} · {ui.fit} {picks} · {ui.failed} {failed}
              </p>
              <div className="mt-4 flex flex-wrap gap-3">
                <button
                  className="open-btn px-5"
                  type="button"
                  onClick={() => download(packHtmlName(), renderBuzzHtml(pack, locale), "text/html")}
                >
                  {ui.html}
                </button>
                <button
                  className="ghost-btn px-5"
                  type="button"
                  onClick={() => download(packJsonName(), JSON.stringify(pack, null, 2), "application/json")}
                >
                  {ui.json}
                </button>
                <button className="ghost-btn px-5" type="button" onClick={() => void onCopy(buildTranslatePrompt(pack, locale))}>
                  {ui.prompt}
                </button>
              </div>
              {pack.notes.length ? (
                <ul className="mt-4 space-y-1 text-[14px] leading-6 text-muted">
                  {pack.notes.map((note) => (
                    <li key={note}>{note}</li>
                  ))}
                </ul>
              ) : null}
              <div className="mt-4 flex flex-wrap gap-2">
                {(
                  [
                    ["all", ui.all],
                    ["pick", ui.fit],
                    ["skip", ui.misses],
                  ] as const
                ).map(([id, label]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setFilter(id)}
                    className={
                      filter === id
                        ? "rounded-full bg-ink px-4 py-2 font-sans text-[13px] text-card"
                        : "rounded-full border border-line px-4 py-2 font-sans text-[13px] text-muted"
                    }
                  >
                    {label}
                  </button>
                ))}
              </div>
              <ul className="mt-4 space-y-3">
                {shown.map((post) => (
                  <li key={post.id || post.url} className="rounded-2xl border border-line bg-card p-4">
                    <p className="font-sans text-[13px] text-muted">
                      {post.author.name || post.author.screen_name}{" "}
                      {post.author.screen_name ? `@${post.author.screen_name}` : ""}
                      {post.fit?.pick ? ` · ${ui.fit}` : ""}
                    </p>
                    {post.error ? (
                      <p className="mt-2 text-accent">{post.error}</p>
                    ) : (
                      <p className="mt-2 whitespace-pre-wrap text-[15px] leading-7">{post.text}</p>
                    )}
                    {post.text_ja && post.text_ja !== post.text ? (
                      <p className="mt-2 whitespace-pre-wrap text-[15px] leading-7 text-accent">{post.text_ja}</p>
                    ) : post.text && !post.text_ja ? (
                      <p className="mt-2 text-[13px] text-muted">{ui.pending}</p>
                    ) : null}
                    {post.fit?.reason ? <p className="mt-2 text-[14px] leading-6">{post.fit.reason}</p> : null}
                    <MediaRow media={post.media} />
                    {post.quote ? (
                      <div className="mt-3 border-l border-line pl-3">
                        <p className="whitespace-pre-wrap text-[14px] leading-6 text-muted">
                          {ui.quote}: {post.quote.text_ja || post.quote.text}
                        </p>
                        <MediaRow media={post.quote.media} />
                      </div>
                    ) : null}
                    {post.replying_to ? (
                      <p className="mt-3 whitespace-pre-wrap border-l border-line pl-3 text-[14px] leading-6 text-muted">
                        {ui.parent}: {post.replying_to.text_ja || post.replying_to.text}
                      </p>
                    ) : null}
                    {post.replies_note ? <p className="mt-2 text-[13px] text-muted">{post.replies_note}</p> : null}
                    {post.replies.map((reply) => (
                      <p key={reply.id} className="mt-2 whitespace-pre-wrap text-[14px] leading-6">
                        {ui.replies}: {reply.text_ja || reply.text}
                      </p>
                    ))}
                    <p className="mt-3 font-sans text-[13px] text-muted">
                      {post.metrics.likes !== null ? `${post.metrics.likes.toLocaleString("en-US")} · ` : ""}
                      <a href={post.url} className="text-accent">
                        {ui.open}
                      </a>
                      <span> · {ui.reviewOnly}</span>
                    </p>
                  </li>
                ))}
              </ul>
              {!shown.length ? <p className="mt-3 text-[15px] text-muted">{ui.none}</p> : null}
              {visible.length > 8 ? (
                <button className="ghost-btn mt-4 px-5" type="button" onClick={() => setExpanded((value) => !value)}>
                  {expanded ? ui.less : `${ui.more} (${visible.length})`}
                </button>
              ) : null}
              <label className="mt-6 block font-sans text-[13px] text-muted" htmlFor="buzz-paste">
                {ui.paste}
              </label>
              <textarea
                id="buzz-paste"
                value={paste}
                onChange={(event) => setPaste(event.target.value)}
                rows={6}
                className="mt-2 w-full rounded-2xl border border-ink bg-card p-4 font-mono text-[13px] leading-6 outline-none focus:border-accent"
              />
              <button className="ghost-btn mt-3 px-5" type="button" onClick={onApply}>
                {ui.apply}
              </button>
            </>
          ) : (
            <p className="mt-3 text-[15px] text-muted">{ui.none}</p>
          )}
        </li>

        <li>
          <h2 className="font-display text-[1.35rem] tracking-[-0.02em]">5. {ui.step5}</h2>
          <p className="mt-2 text-[15px] leading-7 text-muted">{ui.step5Body}</p>
          <div className="mt-4 flex flex-wrap gap-3">
            <button
              className="open-btn px-5 disabled:opacity-40"
              type="button"
              disabled={!pack}
              onClick={() => pack && void onCopy(buildDraftPrompt(pack, locale))}
            >
              {ui.draft}
            </button>
            <a className="ghost-btn px-5" href={buzzHref}>
              {ui.buzz}
            </a>
          </div>
        </li>

        <li>
          <h2 className="font-display text-[1.35rem] tracking-[-0.02em]">6. {ui.step6}</h2>
          <p className="mt-2 text-[15px] leading-7 text-muted">{ui.step6Body}</p>
        </li>
      </ol>
      {message ? <p className="mt-6 text-[15px] text-accent">{message}</p> : null}
    </div>
  );
}
