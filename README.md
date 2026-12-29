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

取込用のCSV（最新は共有フォルダの `skinfinder-seed-data-v0.3.2.zip`。27商品・成分338件）を `seed-data/` に置いてから実行します。CSVは Git に入りません（理由は下の「データの扱い」）。

```bash
npm run db:seed -- --publish
```

- `--publish` … 取り込んだ商品・成分を「公開中」にします。公開中でないデータは RLS で画面に出ないため、ローカルで見るときは付けてください。
- CSVの場所を変えるときは `--dir <フォルダ>`。
- 接続先は `DATABASE_URL`（既定はローカル Supabase）。localhost 以外には `--allow-remote` を付けない限り書き込みません。
- すでにDBにある商品・ブランド・成分の公開状態（status）は上書きしません。削除依頼で非公開にした商品は、`--publish` を付けても公開に戻りません。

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
| `npm run takedown -- …` | 削除依頼を受けた商品をすぐ非公開にする（下の「削除依頼を受けたら」） |
| `npm run import:package -- --file …` | 商品パッケージから転記した全成分を取り込む（下の「パッケージから転記する」） |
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
    ingredients/[slug]/page.tsx 成分ページ（配合目的・別名・含む商品・出典）
    gate/                     合言葉の入力（限定公開のとき。SITE_PASSWORD）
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
    takedown/page.tsx         掲載情報の削除・訂正のご依頼（メーカー・権利者向けの窓口）
    terms/ privacy/ ads/      利用規約・プライバシーポリシー・広告の表示について（下書き）
    api/revalidate/route.ts   公開データのキャッシュを消す（削除依頼で非公開にしたあと）
    globals.css               デザイントークン（色・書体・角丸）
  components/                 ヘッダー・フッター・PR表記つき購入先など
    illustrations/            研究ノート風のイラスト（自作のSVG。出所は同じフォルダの README）
  lib/
    queries.ts                データ取得（Supabase の関数を呼ぶ。数分キャッシュ）
    supabase.ts               公開データ用の Supabase クライアント（anon キー）
    supabase/server.ts        ログイン中の本人として使うクライアント（Cookie のセッション）
    supabase/proxy.ts         セッションの更新、未ログイン・未同意のときの転送（src/proxy.ts から呼ぶ）
    auth.ts                   ログイン中のユーザーを取る
    operator.ts               運営者情報・連絡先・規約類の差し込み項目（.env で設定）
    skinlog/                  肌ログの項目・日付（日本時間）・データ取得・入力の確認
supabase/
  config.toml                 ローカル Supabase の設定
  migrations/
    20261228000000_init_schema.sql          スキーマ v0.1（26テーブル・RLS）
    20261228000100_public_read_functions.sql 第1段階の読み取り用関数
    20261229000000_skin_log.sql              肌ログ（同意・使ったもの・使用感の軸・保存用の関数・アカウント削除）
    20261230000000_ingredient_pages.sql      成分ページ（slug・関連成分）
    20261231000000_takedown_and_sources.sql  削除依頼で非公開・出典の種類・区分・公開範囲の絞り込み
    20270101000000_api_grants.sql            Data API の権限（新しい Supabase プロジェクト用）
scripts/seed.mts              CSV取り込み
scripts/check-env.mjs         .env.local の確認（npm run dev の前に自動）
scripts/test-rls.mts          本人以外が見られないことの確認（npm run test:rls）
scripts/takedown.mts          削除依頼を受けた商品を非公開にする（npm run takedown）
scripts/import-package.mts    パッケージから転記した全成分の取り込み（npm run import:package）
templates/package-transcription.csv  パッケージ転記の入力用テンプレート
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

- **取込用CSVはリポジトリに入れていません**（公開リポジトリのため）。共有フォルダの zip から `seed-data/` に置いて使います。
- 今の27商品の全成分は、どれも利用規約で無断の転載を禁じているメーカー公式サイトから取ったものです。2026-12-28 の判断で、専門家への相談は後回しにし、次の形で進めます（下の「掲載のルールと削除依頼への対応」）。
  - 27商品は公開に使う。ただし削除依頼の窓口を置き、依頼が来たらすぐ非公開にする
  - 少しずつ、商品パッケージ（現物）からの転記に置き換える
- 成分の説明・INCI名・分類はAIの下書きで、未確認です。画面上部の「開発用の画面です」の帯（`NEXT_PUBLIC_DATA_NOTICE=dev`）は、公開前の確認が済むまで外さないでください。

## 掲載のルールと削除依頼への対応

### 掲載してよい項目

商品について載せるのは、**全成分・商品名・ブランド名・容量・化粧品か医薬部外品かの区分**だけです（2026-12-28 決定）。

- パッケージの写真やデザイン、キャッチコピー、商品の説明文、効果をうたう文言は載せない。
- 価格はアフィリエイト（販売店）から提供される情報を使う。公式サイトから写した価格は画面に出さない（`get_product_detail` は出典が `retailer` の価格だけを返す）。
- 版のメモ（`product_versions.change_notes`）は作業用で、公式ページの注意書きの文言を含むため画面に出さない。
- 成分の説明は当サイトが独自に書いたもので、メーカーの説明文を写さない。

### 出典の種類（`sources.source_type`）

| 値 | 意味 |
| --- | --- |
| `official_site` | メーカー公式サイトの表示をもとにしたもの（今の27商品すべて） |
| `package` | 商品パッケージ（現物）の表示を転記したもの |
| `maker_permission` | メーカーから掲載の許可を得た情報 |
| `retailer` | 販売店（アフィリエイト）から提供された情報（価格など） |

商品ページの「情報の出典」に種類を出し、`official_site` のときは「パッケージの表示からの転記に順次置き換えている」と添えます。

### 削除依頼を受けたら

窓口は `/takedown`（掲載情報の削除・訂正のご依頼）。連絡先は `.env.local`（本番は Vercel）の `NEXT_PUBLIC_CONTACT_EMAIL` に入れます。各商品ページとフッターからリンクしています。

1. 依頼の内容を確かめる（どの商品・どの情報か）。メーカー・権利者からの削除依頼は、理由を問わず非公開にする方針です。
2. 本番のDBで、その商品を非公開にする。

   ```bash
   # 本番（クラウド）の接続文字列を DATABASE_URL に入れて実行（Supabase の Database 設定の接続文字列）
   npm run takedown -- --product curel-lotion3 --org "花王" --summary "全成分の掲載をやめてほしい" --ref "1/5 受信メール" --allow-remote
   # ブランドごと：--brand "キュレル"　　まず確かめる：--dry-run　　一覧：--list
   ```

   - 商品の公開状態が `archived` になり、`takedown_at` に日時が入ります。商品ページ・商品検索・成分ページの商品一覧・サイトマップから消えます（RLS で見えなくなる）。
   - 全成分・出典の行はDBに残りますが、管理者以外には見えません。肌ログにその商品を登録していた人には、商品名とブランド名だけが見えます（全成分は見えない）。新しく登録はできません。
   - 依頼の控えは `takedown_requests`（会社名・依頼の内容・受付の控え。個人名や個人の連絡先は書かない）、変更は `change_logs` に残ります。
   - `takedown_at` が入った商品は、`npm run db:seed -- --publish` でも公開に戻りません。戻すときは `npm run takedown -- --restore --product <slug> --summary "理由"`。
3. サイトのキャッシュを消す。`NEXT_PUBLIC_SITE_URL` と `REVALIDATE_SECRET`（Vercel と手元の両方に同じ値）を設定しておけば、スクリプトが最後に自動で `POST /api/revalidate` を呼びます。設定していなければ、Vercel で再デプロイしてください。
4. 依頼者に、対応した内容と日時を返信する。

### パッケージから転記する

手元にある商品のパッケージから全成分を転記して、公式サイト由来の版と置き換えます。

1. `templates/package-transcription.csv` をコピーして、1行に1商品を書きます（「（記入例）」で始まる行は読み飛ばされます）。

   | 列 | 書くこと |
   | --- | --- |
   | `product_slug` | 今ある商品は、その商品の slug（例 `curel-lotion3`）。新しい商品は、半角英小文字・数字・ハイフンで新しく決める |
   | `brand_name` / `product_name` | パッケージの表示どおり |
   | `category` | `lotion` / `serum` / `emulsion` / `cream`（化粧水・美容液・乳液・クリームでも可） |
   | `product_kind` | 「化粧品」か「医薬部外品」（パッケージの表示どおり。わからなければ空欄） |
   | `capacity_value` / `capacity_unit` | 容量（例 `150` と `mL`、`40` と `g`） |
   | `ingredient_text` | 全成分を、パッケージの表示どおりの順番・表記で、読点（、）区切りで。医薬部外品の「有効成分：」「その他の成分：」の見出しはそのままでよい（取り込み時に外します） |
   | `transcribed_on` | 転記した日（`2027-01-05`） |
   | `checked_on` | 写真とCSVを見比べて確かめた日（確かめていなければ空欄。空欄なら「要確認」の扱い） |
   | `photo_ref` | 手元に残した写真のファイル名（控え。写真そのものはサイトに載せない） |
   | `notes` | 作業用のメモ（任意） |

   書かないもの：キャッチコピー、商品の説明、効果の文言、価格、写真。
2. まず確かめる：`npm run import:package -- --file 転記.csv --dry-run`。成分辞典にない成分名が一覧で出ます（辞典に足すか、別名に登録する）。
3. 取り込む：`npm run import:package -- --file 転記.csv`（新しい商品も公開するなら `--publish`。本番は `--allow-remote`）。
   - 出典「パッケージ表示（package）」が1件でき、新しい版が現行版になります。それまでの公式サイト由来の版は公開されなくなります（DBには残り、肌ログでその版を使っていた本人にだけ見える）。
   - 同じ全成分のパッケージ転記がすでに現行版なら何もしません。
   - 削除依頼で非公開にした商品は、取り込んでも公開に戻りません。

## 表示のルール

- 成分の説明は「配合の目的・一般的な性質」までにし、効果・効能を断定しない（化粧品の効能の範囲を超えない）。医薬部外品の有効成分の効能は「商品ごとに承認された範囲」とし、一般化しない。
- 購入先（アフィリエイト）リンクを出すときは、同じ枠に「PR」表記と説明文を必ず付ける（`ShopLinks` コンポーネント）。リンクには `rel="sponsored"` を付ける。全ページのフッターにも「PR」とアフィリエイト広告を利用している旨、商標と非提携の表記を出す。
- 検索結果の並び順は広告の有無や報酬の額で変えない。
- 定期購入を条件にした商品（「初回だけ安い」など、報酬の高い案件）の広告は使わない。
- 肌ログの記録を集計して、商品ページなどで商品の評価として出さない（商品ページにあるのは「肌ログで記録をはじめる」の案内だけ）。
- 肌ログの自由記入欄には「病名や通院・治療、処方された薬のことは書かないでください」と添える（`MemoHealthNote`）。

### 規約類と差し込み項目

利用規約（`/terms`）・プライバシーポリシー（`/privacy`）・広告の表示について（`/ads`）は**下書き**です（専門家の確認前。各ページの上に帯が出ます）。運営者名などの値はコードに書かず、`.env.local`（本番は Vercel の環境変数）で差し込みます。未設定の項目は画面に「［未設定：…］」と出ます。

| 変数 | 内容 |
| --- | --- |
| `NEXT_PUBLIC_OPERATOR_NAME` | 運営者の氏名または屋号・会社名 |
| `NEXT_PUBLIC_OPERATOR_ADDRESS` | 運営者の住所（空なら「ご請求があれば遅滞なくお知らせします」と出る） |
| `NEXT_PUBLIC_CONTACT_EMAIL` | 問い合わせ・削除依頼の受付メール |
| `NEXT_PUBLIC_TAKEDOWN_FORM_URL` | 削除依頼の受付フォーム（任意） |
| `NEXT_PUBLIC_SUPABASE_REGION` / `NEXT_PUBLIC_VERCEL_REGION` | データの保存先・処理のリージョン |
| `NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE` / `NEXT_PUBLIC_LEGAL_COURT` / `NEXT_PUBLIC_BACKUP_RETENTION` | 制定日・管轄裁判所・削除後にバックアップに残る期間 |
| `NEXT_PUBLIC_AFFILIATE_PROGRAMS` | 参加しているアフィリエイト（Amazon を含めると、アソシエイトの定型文も出る） |
| `NEXT_PUBLIC_LEGAL_STATUS` | 専門家の確認が済んだら `final`（それまで「下書き」の帯が出る） |

`npm run env:check` は、`NEXT_PUBLIC_SITE_URL` か `SITE_INDEXING=on` を入れたときに、空の項目を知らせます。
- 秘密のキー（`service_role` など）はコミットしない。`.env*` は `.env.example` 以外 Git 対象外です。

## 検索から来る人の入口（成分ページ）

成分辞典の各ページ（`/ingredients/glycerin` など）を、「〇〇とは」と検索した人の入口にする作りです。

- **URL**：成分ごとの `slug`（`ingredients.slug`）。INCI名があれば INCI名から（`glycerin`、`butylene-glycol`）、なければ表示名称から（`酵母エキス-3`）、一度だけ自動で作ります。あとで INCI名や表示名称を直しても URL は変わりません（変えたいときは `slug` 列を直接直し、古い URL は転送されないことに注意）。取込用CSVに `slug` 列は要りません。以前の `/ingredients/<id>` は新しい URL に 308 で転送します。
- **タイトル・説明文**：「〇〇とは｜配合目的・性質と配合商品」。説明文は成分の説明と配合商品数から作ります。canonical を付け、`/ingredients?q=` の検索結果は一覧ページに正規化します。
- **構造化データ**：パンくず（BreadcrumbList）と、成分辞典の用語（DefinedTerm）。商品（Product）やレビューの構造化データは付けません。
- **静的生成**：公開中の成分ページはビルド時にすべて作ります（`generateStaticParams`）。あとから足した成分は初回アクセス時に作られて保存されます。データの読み込みは数時間キャッシュします。
- **サイトマップ・robots**：`/sitemap.xml`（公開中の成分・商品ページ）と `/robots.txt`。
- **内部リンク**：成分ページ → 配合商品（全成分表示の何番目か）・一緒に配合されていることが多い成分・同じ分類の成分・肌ログの登録。商品ページの全成分 → 成分ページ。成分辞典の一覧は全件を出します。
- **アフィリエイトとの距離**：成分ページには購入先ボタンを置きません（成分の説明のすぐ後に購入ボタンがあると、説明全体が広告と見られるおそれがあるため。権利調査メモの薬機法の節）。
- **一覧の「まず知っておきたい成分」**：`src/lib/featuredIngredients.ts`。説明を手厚くした優先成分です。

### 検索に載せるとき（公開の準備ができてから）

初期設定では、**検索エンジンに載らないようにしています**（robots.txt で全ページの巡回を拒否、全ページに noindex）。データの権利と専門家の確認が終わる前や、Vercel のプレビューが検索に載らないようにするためです。

1. Vercel の本番環境の環境変数に `NEXT_PUBLIC_SITE_URL=https://（公開先）` と `SITE_INDEXING=on` を入れて、再デプロイする（ビルド時に決まります）。
2. Google Search Console にサイトを登録し、`https://（公開先）/sitemap.xml` を送信する。
3. 数週間後から、Search Console の「検索パフォーマンス」で、どの成分がどの言葉で表示されているかを見て、説明を手厚くする成分を入れ替える。

## 肌ログのしくみ

- **ログイン**：Supabase Auth のメールアドレス＋パスワード。セッションは Cookie に入り、`src/proxy.ts` がリクエストごとに更新します。`/log/` の下は、未ログインならログイン画面へ、同意がまだなら同意画面へ送ります。
- **本人だけ**：個人データの表はすべて RLS で「本人の行だけ読める・書ける」にしています。複数の表に書く処理（使用商品の登録、毎日の記録、使用終了、使用感）は SQL の関数にまとめ、呼び出した本人の権限で動かしています（RLS がそのまま効く）。サーバーアクションは入力を必ずサーバーで確かめます。
- **記録の決まり**：肌の6項目は 1＝気にならない 〜 5＝とても気になる。選ばなかった項目は 0 ではなく未評価（null）。毎日の記録は商品に必須でひもづけず、その日に使ったものを0個以上選べます。同じ商品を買い直したときは、別の使用期間として登録できます。肌と使用感は別のチャート（使用感は高いほど高評価）。
- **日付**：日本時間で扱います（サーバーの時刻帯に左右されないように、日付はアプリから渡します）。
- **アカウント削除**：`delete_my_account()` で `auth.users` を消し、個人データは外部キーの `on delete cascade` ですべて消えます（全削除の方針。匿名化はしません）。
- **表現**：チャートや履歴には「あなたの自己評価で、商品の効果を示すものではない」と書き、変化は「記録の差が大きかった項目」として数字だけを出します（良くなった・効いたとは書かない）。
- **まだ入っていないもの**：写真の保存（テーブルとストレージの権限は用意済み。画面はまだ）、使用履歴の編集、お気に入り・タグ、月次レポート。

## 家族・知人だけに公開する（合言葉つきの限定公開）

検索には載せず、合言葉を知っている人だけが開ける形で公開する手順です。Windows の PowerShell を前提にしています。

### 合言葉のしくみ

- `SITE_PASSWORD` に値を入れると、全ページが合言葉の入力画面（`/gate`）の後ろになります（`src/proxy.ts`・`src/lib/siteGate.ts`）。一度入れば、その端末とブラウザでは30日間聞かれません。
- 空なら合言葉なし（手元の開発はそのまま）。合言葉を変えると、入っていた人も入り直しになります。
- 素通りするのは、合言葉の画面と受付、`robots.txt`、静的ファイル、削除依頼のキャッシュ消去（`/api/revalidate`。こちらは `REVALIDATE_SECRET` で守られている）だけです。
- 検索に載せない設定（`SITE_INDEXING` は空のまま）はそのまま続きます。合言葉があると検索エンジンは中を見られません。

### 1. Supabase（クラウド）

1. https://supabase.com でアカウントを作り、New project。
   - Region：**Northeast Asia (Tokyo)**
   - Database Password：英数字だけのものにして控える（記号があると接続文字列で困ります）
   - Data API などのセキュリティの選択肢は既定のままでよい
2. できたら上の「Connect」→「Session pooler」の接続文字列をコピーし、`[YOUR-PASSWORD]` を控えたパスワードに置き換える。
3. PowerShell で（`C:\dev\SKINFINDER`）：

   ```powershell
   git pull
   npm install
   $env:DATABASE_URL = "postgresql://postgres.xxxx:パスワード@aws-1-ap-northeast-1.pooler.supabase.com:5432/postgres"
   npx supabase@latest db push --remote="$env:DATABASE_URL"
   npm run db:seed -- --publish --allow-remote
   ```

   - `db push` はテーブル・RLS・関数を作ります（確認が出たら `y`）。
   - `db:seed` は `seed-data/` の v0.3.2 の CSV をクラウドに入れます。
   - `$env:DATABASE_URL` はその PowerShell の窓を閉じると消えます（.env.local には書かなくてよい）。
4. Authentication →「Sign In / Providers」→ Email で **Confirm email をオフ**にする。
   Supabase 標準のメール送信は、Supabase のチームのメンバー宛てにしか届かず、1時間に2通までのため、家族の登録確認メールが届きません。家族テストの間は確認メールなしで登録できるようにします（独自のメール送信（SMTP）を設定したら戻す）。
5. Project Settings → API Keys の **Publishable key**（`sb_publishable_…`）と、Project URL（`https://xxxx.supabase.co`）を控える。secret キーは使いません。

### 2. Vercel

1. https://vercel.com で GitHub アカウントでサインアップし、Add New → Project → `satohir/SKINFINDER` を Import。
2. Environment Variables に次を入れて Deploy（ビルドのときに成分ページを作るため、先に Supabase の手順を済ませておく）。

   | 変数 | 値 |
   | --- | --- |
   | `NEXT_PUBLIC_SUPABASE_URL` | Project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Publishable key |
   | `SITE_PASSWORD` | 家族に伝える合言葉（8文字以上） |
   | `NEXT_PUBLIC_DATA_NOTICE` | `dev`（「開発用」の帯を出したままにする） |
   | `NEXT_PUBLIC_OPERATOR_NAME` / `NEXT_PUBLIC_CONTACT_EMAIL` | 運営者名・連絡先（規約類に出る） |
   | `NEXT_PUBLIC_SUPABASE_REGION` / `NEXT_PUBLIC_VERCEL_REGION` | `Northeast Asia (Tokyo)` / `Tokyo, Japan (hnd1)` |
   | `REVALIDATE_SECRET` | 16文字以上のランダムな文字列 |

   `SITE_INDEXING` は入れない（検索に載せない）。関数の実行場所は `vercel.json` で東京（hnd1）にしています。
3. 公開された URL（`https://xxxx.vercel.app`）がわかったら：
   - Vercel の環境変数に `NEXT_PUBLIC_SITE_URL=https://xxxx.vercel.app` を足して、Deployments から Redeploy。
   - Supabase の Authentication → URL Configuration で、Site URL にその URL、Redirect URLs に `https://xxxx.vercel.app/auth/confirm` を入れる。
4. スマホで URL を開き、合言葉 → 商品・成分の表示 → 肌ログの新規登録 → 同意 → 記録、まで通ることを確かめる。

### 権限について（新しい Supabase プロジェクト）

Supabase は 2026年5月30日以降に作られたプロジェクトで、public の新しい表に `anon` / `authenticated` の権限を自動で付けなくなりました。`20270101000000_api_grants.sql` で必要な権限を明示しています（行ごとの制限はこれまでどおり RLS）。表を足すときは、同じマイグレーションで RLS・ポリシーと一緒に `grant` を書いてください。RLS のない表があると、このマイグレーションは止まります。

### クラウドの Supabase で使うとき

- Authentication の URL 設定で、Site URL に公開先の URL、Redirect URLs に `https://（公開先）/auth/confirm` を入れます。確認メールを有効にすると、登録後に「確認メールを送りました」と出て、メールのリンクから同意画面へ進みます。
- `NEXT_PUBLIC_SITE_URL` を入れると、確認メールの戻り先にその URL を使います（入れなければアクセスされたホスト名から作ります）。

## これから

- 一般公開（今は合言葉つきの限定公開。上の「家族・知人だけに公開する」）
- 27商品の全成分を、パッケージ転記（`npm run import:package`）に順に置き換える。データの目視確認
- 肌ログの同意文・利用規約・プライバシーポリシー・広告の表示を専門家に確認してもらい、正式な文面にする（今は下書き。同意文を変えたら `CONSENT_VERSION` を上げる）
- 写真の保存（非公開バケット、位置情報の削除）、使用履歴の編集
- `change_logs` の記録用トリガー、管理画面（今は非公開・取り込みのスクリプトだけが記録する）
