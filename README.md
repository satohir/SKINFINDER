# SKIN FINDER

**あなたの肌を、いちばん知っているのはあなた。**

使った化粧品とその日の肌を記録する「MY SKIN LOG（肌ログ）」と、全成分・出典つきの化粧品成分データベースのWebサービスです。

- 第1段階：公開DB … 商品検索・商品詳細・成分辞典・成分詳細
- 第2段階：肌ログ … ログイン、記録の扱いへの同意、毎日の肌の記録、使用商品の登録、使用履歴とチャート、マイページと肌カレンダー

技術：Next.js 16（App Router・TypeScript・Tailwind CSS v4）／ Supabase（PostgreSQL・Auth・RLS）／ Vercel（予定）

---

## 手元で動かす

### 必要なもの

- Node.js 22.18 以上
- Docker（Docker Desktop など）… ローカルの Supabase を動かすのに使います

### 1. 依存パッケージを入れる

```bash
npm install
```

### 2. ローカルの Supabase を立ち上げる

```bash
npx supabase start
```

初回は Docker イメージの取得に時間がかかります。立ち上がると `supabase/migrations/` のSQL（テーブル26個・RLS・検索用の関数）が自動で適用されます。

表示された接続情報から、`.env.local` を作ります。

```bash
cp .env.example .env.local
npx supabase status   # 「Publishable key」（古いCLIでは「anon key」）を確認
```

`.env.local` の `NEXT_PUBLIC_SUPABASE_ANON_KEY=` にそのキーを貼ります。`service_role` / `secret` キーは使いません（貼らない）。

`.env.local` が読み込まれているかは、次で確かめられます（`npm run dev` の前にも自動で動きます）。

```bash
npm run env:check
```

Windows では、ファイル名が `.env.local.txt` になっている（メモ帳）、文字コードが UTF-16 になっている（PowerShell 5 の `>` や `Out-File`）、のどちらかで「書いたのに読み込まれない」ことがよくあります。UTF-16 のときは、このコマンドが自動で UTF-8 に直します（元のファイルは `.env.local.utf16.bak` に残ります）。直したあとは `npm run dev` を起動し直してください。

#### 新しいマイグレーションが増えたとき

`git pull` で `supabase/migrations/` にファイルが増えたら、データを残したまま足りない分だけ適用できます。

```bash
npx supabase migration up
```

### 3. 開発用データを取り込む

取込用のCSV（30商品・成分109件）を `seed-data/` に置いてから実行します。CSVは Git に入りません（理由は下の「データの扱い」）。

```bash
npm run db:seed -- --publish
```

- `--publish` … 取り込んだ商品・成分を「公開中」にします。公開中でないデータは RLS で画面に出ないため、ローカルで見るときは付けてください。
- CSVの場所を変えるときは `--dir <フォルダ>`。
- 接続先は `DATABASE_URL`（既定はローカル Supabase）。localhost 以外には `--allow-remote` を付けない限り書き込みません。

### 4. 画面を開く

```bash
npm run dev
```

http://localhost:3000 を開きます。Supabase Studio（DBの中身を見る画面）は http://localhost:54323 です。

### 5. 肌ログを試す

1. http://localhost:3000/log を開き、「新規登録して肌ログをはじめる」から、メールアドレスとパスワード（8文字以上）で登録します。ローカルの Supabase はメールの確認がない設定なので、架空のアドレス（例：`test1@example.com`）でそのまま登録できます。
2. 「肌ログの記録の扱いについて」の3項目に同意します（文面は下書き）。
3. 「商品を追加」で使っている化粧品を登録します。成分データベースから選ぶか、ない商品は自分で入力します。使い始めたときの肌も記録できます。
4. 「今日の肌を記録」で6項目をタップし、その日に使ったものを選んで保存します。カレンダーの日付を押すと、過去の日の記録もつけられます。
5. マイページの「使用中の商品」から使用履歴を開くと、使用開始時と最近の肌のチャート、使用感のチャートが見られます。

送られたメール（クラウドで確認メールを使うとき）は、ローカルでは http://127.0.0.1:54324 で見られます。

### 本人以外が見られないことを確かめる

```bash
npm run test:rls
```

テスト用のユーザーを2人作り、未ログインやもう1人のユーザーから、記録が見えない・書き換えられない・なりすませないことを API 経由で確かめます（41項目）。最後に2人ともアカウント削除で消し、全削除できることも確かめます。ローカルの Supabase に向けてだけ動きます。

### DBを作り直すとき

```bash
npx supabase db reset          # マイグレーションを最初から適用し直す（データは消える）
npm run db:seed -- --publish   # データを入れ直す
```

### そのほかのコマンド

| コマンド | 内容 |
| --- | --- |
| `npm run build` | 本番用ビルド |
| `npm run lint` | ESLint |
| `npm run typecheck` | 型チェック |
| `npm run env:check` | `.env.local` が読み込める状態か確かめる |
| `npm run test:rls` | 肌ログの記録が本人以外から見えないことを確かめる |
| `npx supabase stop` | ローカルの Supabase を止める |

---

## フォルダ構成

```
src/
  app/
    page.tsx                  トップ（B案デザイン）
    products/page.tsx         商品検索（名前・カテゴリ・含む成分・含まない成分）
    products/[slug]/page.tsx  商品詳細（全成分の原文と整理済み一覧・出典・購入先）
    ingredients/page.tsx      成分辞典（表示名称・INCI名・別名で検索）
    ingredients/[id]/page.tsx 成分詳細（配合目的・別名・含む商品・出典）
    login/                    ログイン・新規登録
    auth/confirm/route.ts     確認メールのリンクの戻り先
    log/page.tsx              肌ログ（未ログインなら紹介、ログイン後はマイページと肌カレンダー）
    log/consent/              記録の扱いへの同意（文面は下書き）
    log/record/               毎日の肌の記録（6項目のタップ・使ったもの・メモ）
    log/products/new/         使用商品の登録（成分DBから選ぶ／自分で入力）
    log/history/[id]/         使用履歴の詳細（肌と使用感のチャート）・使用終了と振り返り・使用感の記録
    log/histories/            使用履歴の一覧
    log/settings/             ログアウト・記録の書き出し・アカウント削除
    log/export/route.ts       記録の書き出し（JSON）
    log/actions.ts            肌ログの保存処理（サーバーアクション。入力はサーバーで必ず確認）
    globals.css               デザイントークン（色・書体・角丸）
  components/                 ヘッダー・フッター・PR表記つき購入先など
    illustrations/            研究ノート風のイラスト（自作のSVG。出所は同じフォルダの README）
  lib/
    queries.ts                データ取得（Supabase の関数を呼ぶ。数分キャッシュ）
    supabase.ts               公開データ用の Supabase クライアント（anon キー）
    supabase/server.ts        ログイン中の本人として使うクライアント（Cookie のセッション）
    supabase/proxy.ts         セッションの更新、未ログイン・未同意のときの転送（src/proxy.ts から呼ぶ）
    auth.ts                   ログイン中のユーザーを取る
    skinlog/                  肌ログの項目・日付（日本時間）・データ取得・入力の確認
supabase/
  config.toml                 ローカル Supabase の設定
  migrations/
    20261228000000_init_schema.sql          スキーマ v0.1（26テーブル・RLS）
    20261228000100_public_read_functions.sql 第1段階の読み取り用関数
    20261229000000_skin_log.sql              肌ログ（同意・使ったもの・使用感の軸・保存用の関数・アカウント削除）
scripts/seed.mts              CSV取り込み
scripts/check-env.mjs         .env.local の確認（npm run dev の前に自動）
scripts/test-rls.mts          本人以外が見られないことの確認（npm run test:rls）
seed-data/                    開発用CSVの置き場所（Git対象外）
```

画面からのデータ取得は、すべて `public_read_functions.sql` の関数（`search_products` / `get_product_detail` / `search_ingredients` / `get_ingredient_detail` / `resolve_ingredient_names`）経由です。どれも呼び出した人の権限で動くので、RLS により公開中のデータだけが返ります。

---

## デザイン

サイトイメージの B案（フォレストグリーン × テラコッタ、明朝の見出し、生成りの背景）を `src/app/globals.css` の `@theme` にまとめています。Tailwind では `bg-forest` `text-muted` `border-line` のように使います。

| トークン | 色 | 使いどころ |
| --- | --- | --- |
| `forest` | `#1E3226` | ヘッダー・ボタン・強調 |
| `forest-soft` | `#E1E8DE` | 「あなたの記録」などのうすい面 |
| `terracotta` | `#E08A63` | 濃い緑の上のボタン・ラベル |
| `terracotta-deep` | `#A3532F` | 生成りの上のリンク・アクセント文字 |
| `paper` | `#F6F2EC` | 背景（生成り） |
| `ink` | `#1E2620` | 本文 |
| `muted` | `#555B52` | 補足の文字 |
| `line` / `line-strong` | `#D9D2C6` / `#BDB5A8` | 区切り線・枠 |
| `olive` | `#5F7A35` | チャート（使用感）用 |

書体：見出しは しっぽり明朝 B1（`font-serif`）、本文は Noto Sans JP（`font-sans`）。どちらも `next/font` で読み込みます。主な文字と背景の組み合わせはコントラスト比 4.5 以上です。

### イラスト

研究ノートのような雰囲気を出すため、実験器具・植物・構造式ふうの模様のイラストを `src/components/illustrations/` に置いています。すべてこのリポジトリのために描いた SVG（Reactコンポーネント）で、外部の写真・素材は使っていません。色はデザイントークンをそのまま使うので、色を変えるとイラストにも反映されます。画像ファイルを読み込まないため、表示も重くなりません。

| 部品 | 使っている場所 |
| --- | --- |
| `HeroIllustration` / `MoleculeField` | トップのヒーロー（アーチの中の実験器具と植物、背景の構造式模様） |
| `IconRecord` / `IconCompare` / `IconIngredient` | トップ「肌ログでできること」の3項目 |
| `IngredientsIllustration` | トップ「成分データベース」 |
| `PrivateNoteIllustration` | トップ「あなたの記録は、あなたのもの」 |
| `PageMotif` | 商品をさがす・成分を調べる・肌ログの見出しの右（スマホでは非表示） |
| `EmptyDishIllustration` | エラー画面・ページが見つからない画面 |

方眼の背景は `bg-grid-paper`（`globals.css`）で付けられます。写真を足すときは、商用利用できるライセンスのものだけを使い、出所とライセンスを `src/components/illustrations/README.md` に書き足してください。実在ブランドの商品・ロゴ、個人がわかる人物写真は使いません。

---

## データの扱い（大事）

- **取込用CSVはリポジトリに入れていません。** 全成分の掲載方法（どこから取得したものを公開してよいか）は専門家への確認待ちで未確定です。今のCSVはメーカー公式サイトから抽出した下書きで、出典サイトの利用規約に再掲載・複製を禁じる記載があるものを含みます。手元の開発用としてだけ使い、本番DBには入れないでください。
- 成分の説明・INCI名・分類はAIの下書きで、未確認です。画面上部の「開発用の画面です」の帯（`NEXT_PUBLIC_DATA_NOTICE=dev`）は、公開前の確認が済むまで外さないでください。

## 表示のルール

- 成分の説明は「配合の目的・一般的な性質」までにし、効果・効能を断定しない（化粧品の効能の範囲を超えない）。
- 購入先（アフィリエイト）リンクを出すときは、同じ枠に「PR」表記と説明文を必ず付ける（`ShopLinks` コンポーネント）。リンクには `rel="sponsored"` を付ける。
- 検索結果の並び順は広告の有無で変えない。
- 秘密のキー（`service_role` など）はコミットしない。`.env*` は `.env.example` 以外 Git 対象外です。

## 肌ログのしくみ

- **ログイン**：Supabase Auth のメールアドレス＋パスワード。セッションは Cookie に入り、`src/proxy.ts` がリクエストごとに更新します。`/log/` の下は、未ログインならログイン画面へ、同意がまだなら同意画面へ送ります。
- **本人だけ**：個人データの表はすべて RLS で「本人の行だけ読める・書ける」にしています。複数の表に書く処理（使用商品の登録、毎日の記録、使用終了、使用感）は SQL の関数にまとめ、呼び出した本人の権限で動かしています（RLS がそのまま効く）。サーバーアクションは入力を必ずサーバーで確かめます。
- **記録の決まり**：肌の6項目は 1＝気にならない 〜 5＝とても気になる。選ばなかった項目は 0 ではなく未評価（null）。毎日の記録は商品に必須でひもづけず、その日に使ったものを0個以上選べます。同じ商品を買い直したときは、別の使用期間として登録できます。肌と使用感は別のチャート（使用感は高いほど高評価）。
- **日付**：日本時間で扱います（サーバーの時刻帯に左右されないように、日付はアプリから渡します）。
- **アカウント削除**：`delete_my_account()` で `auth.users` を消し、個人データは外部キーの `on delete cascade` ですべて消えます（全削除の方針。匿名化はしません）。
- **表現**：チャートや履歴には「あなたの自己評価で、商品の効果を示すものではない」と書き、変化は「記録の差が大きかった項目」として数字だけを出します（良くなった・効いたとは書かない）。
- **まだ入っていないもの**：写真の保存（テーブルとストレージの権限は用意済み。画面はまだ）、使用履歴の編集、お気に入り・タグ、月次レポート。

### クラウドの Supabase で使うとき

- Authentication の URL 設定で、Site URL に公開先の URL、Redirect URLs に `https://（公開先）/auth/confirm` を入れます。確認メールを有効にすると、登録後に「確認メールを送りました」と出て、メールのリンクから同意画面へ進みます。
- `NEXT_PUBLIC_SITE_URL` を入れると、確認メールの戻り先にその URL を使います（入れなければアクセスされたホスト名から作ります）。

## これから

- Supabase のクラウドプロジェクト作成と Vercel への公開（環境変数は `.env.example` と同じ名前）
- 全成分の取得元の確定（パッケージ転記への切り替えなど）と、データの目視確認
- 肌ログの同意文・利用規約・プライバシーポリシーを専門家に確認してもらい、正式な文面にする（今は下書き。文面を変えたら `CONSENT_VERSION` を上げる）
- 写真の保存（非公開バケット、位置情報の削除）、使用履歴の編集
- `change_logs` の記録用トリガー、管理画面
