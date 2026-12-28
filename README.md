# SKIN FINDER

**あなたの肌を、いちばん知っているのはあなた。**

使った化粧品とその日の肌を記録する「MY SKIN LOG（肌ログ）」と、全成分・出典つきの化粧品成分データベースのWebサービスです。

- 第1段階（このリポジトリの今の範囲）：公開DB … 商品検索・商品詳細・成分辞典・成分詳細
- 第2段階：肌ログ … ログイン、毎日の肌の記録、使用履歴、チャート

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
    log/page.tsx              肌ログ（準備中）
    globals.css               デザイントークン（色・書体・角丸）
  components/                 ヘッダー・フッター・PR表記つき購入先など
    illustrations/            研究ノート風のイラスト（自作のSVG。出所は同じフォルダの README）
  lib/
    queries.ts                データ取得（Supabase の関数を呼ぶ。数分キャッシュ）
    supabase.ts               Supabase クライアント（anon キー）
supabase/
  config.toml                 ローカル Supabase の設定
  migrations/
    20261228000000_init_schema.sql          スキーマ v0.1（26テーブル・RLS）
    20261228000100_public_read_functions.sql 第1段階の読み取り用関数
scripts/seed.mts              CSV取り込み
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

## これから

- Supabase のクラウドプロジェクト作成と Vercel への公開（環境変数は `.env.example` と同じ名前）
- 全成分の取得元の確定（パッケージ転記への切り替えなど）と、データの目視確認
- 第2段階：ログイン（Supabase Auth）と肌ログの画面
- `change_logs` の記録用トリガー、管理画面
