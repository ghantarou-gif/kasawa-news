# NyanChu

ニュースが主で、旅ガイドとKindle本のページが脇にあるホームページです。見出しは日付カードに溜まり、クリックするとその日のフィードが開きます。

## 動かし方

```bash
npm run dev
```

http://localhost:3000

Vercel 本番（https://kasawa-news.vercel.app）が `402 DEPLOYMENT_DISABLED` のときは、GitHub Pages が代替公開先です: https://ghantarou-gif.github.io/kasawa-news/ja/

## 直す場所

- 旅ガイド記事: `src/lib/travel.ts`（配列の先頭に追加）
- 本の書名・紹介・Kindle URL: `src/lib/book.ts`
- アフィリエイト先: `src/lib/affiliate.ts`（`travel-hotel` / `travel-tour` / `travel-book`）
- Google AdSense: `.env` の `NEXT_PUBLIC_ADSENSE_*`（下記）
- X用コメント（記事IDキー）: `data/takes.json`
- 本番URL（OGP用）: `.env` の `NEXT_PUBLIC_SITE_URL`
- X検索ツール連動: `.env` の `NEXT_PUBLIC_NYANCHU_URL` / `integrations/README.md`
- RSSの配信元: `src/lib/feeds.ts`
- 画面の文言: `src/lib/i18n.ts`
- 会員ページの「イスラム・ムスリム関連ニュース」（自動収集）: `/ja/members/x/news`。拾う語と日本に限る条件は `src/lib/islam-watch.ts`。RSSの配信元（`src/lib/feeds.ts`）から集める。`watchFeed(...)` で足した配信元（Arab News、Geo News、日本ファクトチェックセンターなど）は会員ページだけに出て、ニュース面とフッターには出ない
- 会員ページの「イスラム・ムスリム情報 元ネタ帳」: `/ja/members/x/sources`。`src/lib/source-watch.ts`（配列の先頭に追加。元動画へのリンクが無いものは `confirmed` にしない）
- 会員ページの投稿在庫: `/ja/members/x/stock`。返信が英語中心の日本語投稿のしきい値とトークンは下の「海外で伸びた日本語投稿」。ブックマークと動画の入れ方は「ブックマークと動画の在庫」
- 会員限定ページ（`/ja/members/x` ほか）: `.env` の `MEMBER_ACCESS_CODES`（カンマ区切り）と、任意で `MEMBER_SECRET`
  - `/ja/members/x` … 会員トップ（目次）
  - `/ja/members/x/guide` … 編集者思考
  - `/ja/members/x/news` … 関連ニュース
  - `/ja/members/x/sources` … 元ネタ帳
  - `/ja/members/x/templates` … 17構文
  - `/ja/members/x/checklist` … チェックリスト
  - `/ja/members/x/frequency` … 投稿本数
  - `/ja/members/x/tool` … 構文メーカー

## 会員限定（編集者思考）

`/ja/members/x` と `/en/members/x` は、会員コードを入れたブラウザだけ本文を出します。`kasawa.news` は名前が引けないので使いません。

いま開ける公開ページは https://ghantarou-gif.github.io/kasawa-news/ja/members/x/ です。ここはブラウザでコードを照合します。照合用のSHA-256は GitHub Actions の `NEXT_PUBLIC_MEMBER_CODE_SHA256` です。

Vercel（https://kasawa-news.vercel.app/ja/members/x）はサーバーで照合します。環境変数 `MEMBER_ACCESS_CODES` が無いと項目は出ません。

```bash
MEMBER_ACCESS_CODES="会員に配るコード"
MEMBER_SECRET="クッキー署名用の長いランダム文字列"
```

Vercel の環境変数に入れて再デプロイします。`MEMBER_SECRET` を変えると、入っている人は一度外れます。

## 海外で伸びた日本語投稿

日本語の投稿のうち、いいねが多く、返信を見たときに英語の割合が高いものを集めます。個人のアカウントを優先します。企業・政府の認証、大手メディアのアカウント、プロフィールに「公式アカウント」「新聞社」などとありフォロワーが2万以上のものは外します。各カードにフォロワー数と「いいね ÷ フォロワー」を出します。

- ページ: 会員の投稿在庫。`/ja/members/x/stock?genre=patriot` と英語版。棚は物語（愛国保守、日米の感動、アメリカの戦争、海を越えた物、一般市民の銃）、現代、NFL、経営者、俳優、短い実話、返信、文化、スポット、NyanChu、知識、5万いいね、ブックマーク、動画。下書きは「在庫に置く」。コピーすると済。返信と5万いいねには、英語返信が多い日本語投稿が入ります。ブックマークと動画は外部から追加します（下の「ブックマークと動画の在庫」）
- 並び替え: いいね、英語の返信の割合、日付
- 自動実行: Netlify の `netlify/functions/overseas-buzz.mjs`。毎日 9:15 と 21:15（日本時間）
- 手動: 会員ページの「今すぐ集める」。GitHub の Actions から `overseas-buzz` を Run workflow しても同じです

投稿IDで重複しません。同じ投稿を再度見つけたときは、いいねなどの数字だけ更新します。返信が条件に届かなかった投稿は、12時間は調べ直しません。保存は最大200件です。

探す範囲は過去10年です。1回では見きれないので、見たところの続きから古い方へ進みます。10年の端まで行ったら、また新しい方から見ます。表示回数は、APIが返したときだけ出します。返ってこない投稿は「—」です。リポスト数は再投稿で、引用は含みません。返信の言語はXが付けた言語を使い、付いていないときだけ文字の種類で判定します。見る返信は新しい順のサンプルです。

### 追加するシークレット

Netlify（サイト `candid-cassata-bceae7`）の Site configuration → Environment variables に入れて、再デプロイします。値はコードに書かないでください。

```bash
X_BEARER_TOKEN="X API v2 の Bearer Token"
CRON_SECRET="長いランダム文字列"
```

- `X_BEARER_TOKEN` は自動更新に必要です。[developer.x.com](https://developer.x.com) のアプリから発行します。過去10年を検索できるプランが必要です。無いときは、同梱の収集結果だけが出ます。
- `CRON_SECRET` は自動実行に必要です。夜3時の投稿在庫と同じ値で構いません。scheduled function が収集APIを叩く合言葉です。

GitHub から手動で回すときだけ、リポジトリの Settings → Secrets and variables → Actions にも追加します。

```bash
NETLIFY_SITE_URL="https://candid-cassata-bceae7.netlify.app"
CRON_SECRET="Netlify と同じ文字列"
```

自動実行そのものは Netlify 側です。GitHub のワークフローは、ボタンを押したときだけ動きます。

### 初期値

未設定なら次の値です。変えたいものは Netlify の環境変数に入れて再デプロイします。

```bash
X_BUZZ_MIN_LIKES="5000"          # いいねの下限
X_BUZZ_MAX_AGE_DAYS="3650"       # 何日さかのぼるか。初期値は約10年
X_BUZZ_MIN_EN_RATIO="0.3"        # サンプルした返信のうち英語の割合。30 でも30%
X_BUZZ_MIN_REPLIES="8"           # 割合を出すために必要な返信の数
X_BUZZ_MIN_ENGLISH="3"           # 英語返信の最低件数。表示は最大5件
X_BUZZ_REPLY_SAMPLE="40"         # 1投稿あたり見る返信数（10〜100）
X_BUZZ_MAX_FOLLOWERS="500000"    # これより多いアカウントは外す。0 で上限なし
X_BUZZ_MAX_CANDIDATES="8"        # 1リクエストで返信欄を調べる件数の上限
X_BUZZ_EXCLUDE_HANDLES=""        # 追加で外すハンドル。カンマ区切り（@ は不要）
```

時刻を変えるときは `netlify/functions/overseas-buzz.mjs` の `schedule` を編集します。これはUTCです。

## ブックマークと動画の在庫

`ブックマーク` は、X のブックマークを原文のまま写さず英語の投稿に書き直したものを置きます。`動画` は、毎日の縦動画（1080×1920、字幕とクレジット入り）と、それに添える英語の投稿を置きます。どちらも未使用が上、その中は新しい順です。本文をコピーすると済が付きます。

開くページは Netlify です。GitHub Pages の静的版にはこの API がありません。

- ブックマーク: `https://candid-cassata-bceae7.netlify.app/ja/members/x/stock?genre=bookmark`
- 動画: `https://candid-cassata-bceae7.netlify.app/ja/members/x/stock/video`（`?genre=video` でも同じ棚）

mp4 自体はこのサイトに置きません。Netlify の関数はリクエストが約 4.5MB、応答のストリームが約 20MB までで、1080×1920 の動画は収まりません。Vercel 本番は止まっているので Vercel Blob も使いません。動画とサムネイルは、作った機械か別の HTTPS の置き場に置き、その URL を JSON の `videoUrl` と `videoPoster` に書きます。オーナーのブラウザがその URL を再生・保存できる必要があります。ファイルは git に入れません。

### 環境変数

Netlify（サイト `candid-cassata-bceae7`）の Site configuration → Environment variables に入れて、再デプロイします。値はコードに書かないでください。`CRON_SECRET` とは別にします。未設定のときは追加できません。

```bash
STOCK_INGEST_SECRET="長いランダム文字列"
```

外部の機械が付けるヘッダーは `Authorization: Bearer <STOCK_INGEST_SECRET>` です。

### 追加する

`POST /api/studio/stock/ingest`

本文は `{ "items": [ ... ] }` です。1件だけなら、そのオブジェクトをそのまま送れます。同じ棚の同じ投稿 ID は足しません（`x.com` と `twitter.com` は同じ ID です）。ブックマークと動画は別の棚なので、同じ投稿を両方に置けます。送り直しても本文は上書きしません。

共通:

- `shelf`: `bookmark` または `video`
- `text`: 書き直した英語。コピーされる本文。4000字まで
- `gloss`: 日本語訳。動画棚では要旨。2000字まで
- `sourceUrl`: 元の投稿の URL（http または https）
- `sourceHandle`: 元の投稿者。`@` は付けても外しても同じ
- `sourceId`: 省略可。投稿 ID の数字。URL から取れるときは不要。URL と違う数字は拒否します
- `videoUrl`: 再生する mp4 の URL。ブックマークでは省略可。動画では必須
- `videoPoster`: 省略可。サムネイルの URL
- `durationSec`: 省略可。1〜600 の秒
- `credit`: 省略可。例 `Credit: @handle`。無いときはハンドルから出します
- `createdAt`: 省略可。ISO 8601。無いときは受信時刻

ブックマークだけ:

- `hooks`: 省略可。別の書き出し。文字列の配列。4件目以降は捨てて3件にします
- `imageUrl`: 省略可。静止画の URL。`videoUrl` があるときは動画を出します

動画だけ:

- `likes`: 選んだ時点のいいね。0 以上の整数
- `likesPerHour`: 選んだ時点の、1時間あたりのいいね。0 以上
- `region`: `海外` または `日本`

一度に 30 件までです。

```bash
SITE="https://candid-cassata-bceae7.netlify.app"

# 1. mp4 を、ブラウザから開ける URL にする。バイトはこのサイトに送らない。
#    CLIP_HOST_TOKEN は置き場側の合言葉で、STOCK_INGEST_SECRET ではない。
#    置き場が PUT を受けないときは、公開ディレクトリへ scp する。
curl -fsS -T clip.mp4 \
  -H "Authorization: Bearer $CLIP_HOST_TOKEN" \
  "https://clips.example.com/9876543210987654321.mp4"
# videoUrl は https://clips.example.com/9876543210987654321.mp4

# 2. ブックマークを足す。動画が無ければ videoUrl を省く。
curl -fsS -X POST "$SITE/api/studio/stock/ingest" \
  -H "Authorization: Bearer $STOCK_INGEST_SECRET" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [{
      "shelf": "bookmark",
      "text": "The quiet part of a city is not the skyline.\nIt is the hour when the train is half empty and nobody is performing.",
      "hooks": [
        "Nobody films the good hour.",
        "The city gets honest at 6 a.m."
      ],
      "gloss": "景色より、人が演じていない時間の話。",
      "sourceUrl": "https://x.com/example/status/1234567890123456789",
      "sourceHandle": "example",
      "videoUrl": "https://clips.example.com/1234567890123456789.mp4",
      "videoPoster": "https://clips.example.com/1234567890123456789.jpg",
      "durationSec": 18,
      "credit": "Credit: @example"
    }]
  }'

# 3. 動画棚を足す。videoUrl は手順 1 の公開 URL。
curl -fsS -X POST "$SITE/api/studio/stock/ingest" \
  -H "Authorization: Bearer $STOCK_INGEST_SECRET" \
  -H "Content-Type: application/json" \
  -d '{
    "items": [{
      "shelf": "video",
      "text": "A stranger held the door, then went back to his phone like it was nothing.",
      "gloss": "見知らぬ人がドアを押さえて、何事もなかったように戻る話。",
      "sourceUrl": "https://x.com/example/status/9876543210987654321",
      "sourceHandle": "example",
      "videoUrl": "https://clips.example.com/9876543210987654321.mp4",
      "videoPoster": "https://clips.example.com/9876543210987654321.jpg",
      "durationSec": 21,
      "credit": "Credit: @example",
      "likes": 48000,
      "likesPerHour": 1600,
      "region": "海外"
    }]
  }'
```

成功すると `{ "added": 1, "skipped": 0, "skippedItems": [], "errors": [], "posts": [ ... ] }` です。`posts` は今回足したものだけです。全部が重複なら `added` は 0 で HTTP 200 です。直すべき項目があると、足せた分は入り、`errors` に `{ "index", "message" }` が付きます。1件も足せずエラーだけなら HTTP 400 です。合言葉が違う、または `STOCK_INGEST_SECRET` が未設定なら HTTP 401 です。

## 旅ガイド（X → サイト → 旅行アフィリ）

1. `src/lib/travel.ts` に観光地の記事を追加
2. アフィリURLを設定（下記「アフィリエイトリンク」）
3. Xに `xHook` の文＋URL `/ja/travel/スラッグ` を投稿
4. 読者が詳細を読み、宿・ツアー枠から遷移

例: `/ja/travel/kyoto-arashiyama`

## アフィリエイトリンク

`/go/<id>` が各アフィリ先へ302リダイレクトします（`utm_source/medium/campaign` を引き継ぐ）。リンク先URLはアカウント固有なので **`.env` に貼るだけ** で有効化できます（コード変更不要・URLはコミットされません）。各ASP（楽天／A8.net／もしもアフィリエイト／Booking.com／Amazonアソシエイト／Klook／KKday 等）で生成したURLをそのまま入れてください。

```bash
# 旅ガイド（記事下の宿・ツアー・本の枠）
AFF_TRAVEL_HOTEL_URL="https://..."   # 宿（楽天トラベル / Booking / じゃらん 等）
AFF_TRAVEL_TOUR_URL="https://..."    # ツアー・体験（未設定ならViatorパートナーリンクが既定で有効）
AFF_TRAVEL_BOOK_URL="https://..."    # ガイド本（Amazonアソシエイト 等）

# ニュース記事のジャンル別枠（任意）
AFF_TECH_URL="https://..."
AFF_BUSINESS_URL="https://..."
AFF_WORLD_URL="https://..."
AFF_JAPAN_URL="https://..."
AFF_SPORTS_URL="https://..."
```

- 各変数は `NEXT_PUBLIC_AFF_*`（例 `NEXT_PUBLIC_AFF_TRAVEL_HOTEL_URL`）でも読めます。
- **`travel-tour` は未設定でも動きます**: Viatorのパートナーリンク（`pid` = ViatorバナーのパートナーID）に飛びます。
- それ以外は未設定の場合、`travel-*` は `/ja/travel` に、その他は `/ja/book` にフォールバックします。
- 優先順位: 環境変数 → `src/lib/affiliate.ts` の `goLinks[id].url`（直書き）→ フォールバック。
- Vercel/Netlify では上記を環境変数に登録して再デプロイ。

### Viator バナー

旅ガイドの一覧（`/ja/travel`）と各記事に Viator のアフィバナー（728×90）を表示します。パートナーID・サイズ等は `src/lib/viator.ts` で設定（既定 `P00316100`）。

- 実装: `src/components/ViatorBanner.tsx`。公式 `banners.js` と同じURL構成でサーバーレンダリングするため、クライアントJS不要で確実に表示されます。
- 記事内の位置: `src/lib/travel.ts` の記事に `viatorBanner: true` を付けると本文上部（ヒーロー直下）、指定なしの記事はアフィ枠の下に表示。
- テキストリンク側: `/go/viator`（Viator直リンク）と `/go/travel-tour`（既定でViator、`AFF_TRAVEL_TOUR_URL` で差し替え可）。

## Google AdSense

サイト確認用の `ca-pub-9222859203841922` は全ページの `<head>` に埋め込んである（`src/lib/adsense.ts`）。スロット未設定のあいだ広告枠は出ない。

1. [Google AdSense](https://www.google.com/adsense/) で所有権確認（コードスニペット）
2. 審査通過後、**表示広告** を3つ作成（ホーム / 日付一覧 / 記事）
3. 環境変数にスロットIDを設定:
   - `NEXT_PUBLIC_ADSENSE_SLOT_HOME`
   - `NEXT_PUBLIC_ADSENSE_SLOT_FEED`
   - `NEXT_PUBLIC_ADSENSE_SLOT_ARTICLE`
4. 再デプロイすると広告枠が表示される（審査中は空白のことがある）

## X → サイト → 広告・アフィリ（ニュース）

1. 日付ページで記事を開き、URL `/ja/n/...` をコピー
2. Xにコメント＋そのURLを貼る
3. 記事ページに広告枠・アフィリ枠と原文リンクが出る
4. `data/takes.json` にコメントを書くと記事ページにも表示される
