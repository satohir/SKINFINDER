/**
 * 商品パッケージ（現物）から転記した全成分を取り込み、公式サイト由来の版と置き換えるスクリプト。
 *
 *   npm run import:package -- --file templates/package-transcription.csv --dry-run   # まず確認
 *   npm run import:package -- --file my-transcriptions.csv                           # 取り込む
 *   npm run import:package -- --file my-transcriptions.csv --publish                 # 新しい商品も公開する
 *
 * 入力は templates/package-transcription.csv と同じ列のCSV（1行＝1商品）。書き方は README の
 * 「パッケージから転記する」を見てください。
 *
 * 載せてよいのは、全成分・商品名・ブランド名・容量・化粧品か医薬部外品かの区分だけです。
 * パッケージの写真・デザイン、キャッチコピー、説明文、効果をうたう文言は、どの列にも書かないでください。
 *
 * 1行ごとに：
 * - 出典（sources）を「パッケージ表示（package）」で1件作る（写真のファイル名などの控えは notes に）
 * - 商品がなければ作る（公開状態は draft。--publish で公開）。あれば区分（化粧品／医薬部外品）を更新
 * - 新しい版（product_versions）を現行版として作り、それまでの現行版は現行版でなくする
 *   （古い版はDBに残るが、公開されない。肌ログでその版を使っていた本人にだけ見える）
 * - 全成分を読点で区切り、成分辞典と照らし合わせて product_version_ingredients を作る
 *   （辞典にない成分は「未照合」として残り、商品ページでは点線で表示される）
 * - 同じ商品の現行版が、同じ全成分のパッケージ転記なら何もしない（何度実行しても同じ結果）
 */
import { readFile } from "node:fs/promises";
import { parse } from "csv-parse/sync";
import type pg from "pg";
import { dbUrl, logChange, parseArgs, purgeSiteCache, withTransaction } from "./lib/db.mts";

const COLUMNS = [
  "product_slug",
  "brand_name",
  "product_name",
  "category",
  "product_kind",
  "capacity_value",
  "capacity_unit",
  "version_label",
  "ingredient_text",
  "transcribed_on",
  "checked_on",
  "photo_ref",
  "notes",
] as const;
type Row = Record<(typeof COLUMNS)[number], string>;

const EXAMPLE_MARK = "（記入例）";
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;

const KIND: Record<string, "cosmetic" | "quasi_drug" | null> = {
  "": null,
  化粧品: "cosmetic",
  cosmetic: "cosmetic",
  医薬部外品: "quasi_drug",
  薬用化粧品: "quasi_drug",
  quasi_drug: "quasi_drug",
};

/** 全成分の文字列を1成分ずつに分ける。「有効成分：」「その他の成分：」のような見出しは取り除く */
export function splitIngredients(text: string): string[] {
  return text
    .replace(/[【［\[](?:有効成分|その他の成分|全成分|成分)[】］\]]\s*[:：]?|(?:有効成分|その他の成分|全成分|成分)\s*[:：]/g, "、")
    .split(/[、，,\n\r]+/)
    .map((s) => s.trim().replace(/^[・･]+|[。．.]+$/g, "").trim())
    .filter(Boolean);
}

function check(row: Row, line: number): string[] {
  const errs: string[] = [];
  const need = ["product_slug", "brand_name", "product_name", "category", "ingredient_text", "transcribed_on"] as const;
  for (const c of need) if (!row[c]?.trim()) errs.push(`${c} が空です`);
  if (row.product_slug && !SLUG.test(row.product_slug.trim())) errs.push("product_slug は半角英小文字・数字・ハイフンだけで書いてください");
  if (!(row.product_kind?.trim() in KIND)) errs.push("product_kind は「化粧品」「医薬部外品」か空欄です");
  const cap = row.capacity_value?.trim();
  const unit = row.capacity_unit?.trim().toLowerCase();
  if (cap && !/^\d+(\.\d+)?$/.test(cap)) errs.push("capacity_value は数字だけ（例 150）");
  if (Boolean(cap) !== Boolean(unit)) errs.push("capacity_value と capacity_unit は両方書くか、両方空欄にします");
  if (unit && unit !== "ml" && unit !== "g") errs.push("capacity_unit は mL か g です");
  for (const c of ["transcribed_on", "checked_on"] as const) {
    const v = row[c]?.trim();
    if (v && !DATE.test(v)) errs.push(`${c} は 2027-01-05 の形で書いてください`);
  }
  return errs.map((e) => `${line}行目: ${e}`);
}

async function importRow(client: pg.PoolClient, row: Row, publish: boolean) {
  const slug = row.product_slug.trim();
  const brandName = row.brand_name.trim();
  const productName = row.product_name.trim();
  const kind = KIND[row.product_kind?.trim() ?? ""];
  const text = row.ingredient_text.trim();
  const checked = row.checked_on?.trim() || null;
  const cap = row.capacity_value?.trim() || null;
  const unit = row.capacity_unit?.trim().toLowerCase() || null;

  const cat = await client.query<{ id: number }>(`select id from categories where slug = $1 or name = $1`, [row.category.trim()]);
  if (!cat.rows[0]) throw new Error(`${slug}: カテゴリ「${row.category}」がありません（lotion / serum / emulsion / cream か、化粧水などの名前）`);

  // ブランド
  let brand = (await client.query<{ id: string }>(`select id from brands where name = $1`, [brandName])).rows[0];
  if (!brand) {
    brand = (await client.query<{ id: string }>(`insert into brands (name) values ($1) returning id`, [brandName])).rows[0];
    await logChange(client, "brands", brand.id, "insert", null, { name: brandName });
    console.log(`  ブランドを追加: ${brandName}`);
  }

  // 商品
  let product = (
    await client.query<{ id: string; brand_id: string; name: string; product_kind: string | null; takedown_at: string | null }>(
      `select id, brand_id, name, product_kind, takedown_at from products where slug = $1`,
      [slug],
    )
  ).rows[0];
  if (!product) {
    product = (
      await client.query(
        `insert into products (brand_id, category_id, name, slug, product_kind) values ($1, $2, $3, $4, $5)
         returning id, brand_id, name, product_kind, takedown_at`,
        [brand.id, cat.rows[0].id, productName, slug, kind],
      )
    ).rows[0];
    await logChange(client, "products", product.id, "insert", null, { slug, name: productName, product_kind: kind });
    console.log(`  商品を追加: ${brandName} ${productName}（${slug}、非公開の下書き）`);
  } else {
    if (product.brand_id !== brand.id || product.name !== productName) {
      console.log(`  ⚠ ${slug} はDBでは「${product.name}」です。商品名・ブランドは変えていません（違う商品なら slug を確かめてください）`);
    }
    if (kind && product.product_kind !== kind) {
      await client.query(`update products set product_kind = $2, updated_at = now() where id = $1`, [product.id, kind]);
      await logChange(client, "products", product.id, "update", { product_kind: product.product_kind }, { product_kind: kind });
    }
  }
  if (product.takedown_at) console.log(`  ⚠ ${slug} は削除依頼で非公開にした商品です。取り込んでも公開には戻しません`);

  // 同じ内容のパッケージ転記がすでに現行版なら何もしない
  const current = (
    await client.query<{ id: string; ingredient_text: string; source_type: string | null }>(
      `select v.id, v.ingredient_text, s.source_type
         from product_versions v left join sources s on s.id = v.source_id
        where v.product_id = $1 and v.is_current`,
      [product.id],
    )
  ).rows[0];
  if (current && current.source_type === "package" && current.ingredient_text === text) {
    console.log(`  変更なし（同じ全成分のパッケージ転記が現行版です）`);
    return { unmatched: [] as string[] };
  }

  // 出典（パッケージ表示）
  const notes = [
    "商品パッケージ（現物）の表示を転記",
    row.photo_ref?.trim() ? `写真の控え: ${row.photo_ref.trim()}` : "",
    row.notes?.trim() ?? "",
  ]
    .filter(Boolean)
    .join("。");
  const source = (
    await client.query<{ id: string }>(
      `insert into sources (source_type, title, retrieved_at, checked_at, notes)
       values ('package', $1, $2::date, $3::date, $4) returning id`,
      [`${brandName} ${productName}（パッケージ表示）`, row.transcribed_on.trim(), checked, notes],
    )
  ).rows[0];

  // 版を置き換える
  if (current) {
    await client.query(`update product_versions set is_current = false where id = $1`, [current.id]);
    await logChange(client, "product_versions", current.id, "update", { is_current: true }, { is_current: false });
  }
  const version = (
    await client.query<{ id: string }>(
      `insert into product_versions
         (product_id, version_label, ingredient_text, capacity_value, capacity_unit, is_current, source_id, verification_status, valid_from)
       values ($1, $2, $3, $4, $5::capacity_unit, true, $6, $7::verification_status, $8::date) returning id`,
      [
        product.id,
        row.version_label?.trim() || null,
        text,
        cap,
        unit,
        source.id,
        checked ? "verified" : "needs_review",
        row.transcribed_on.trim(),
      ],
    )
  ).rows[0];
  await logChange(client, "product_versions", version.id, "insert", null, { product_id: product.id, source: "package" });

  // 全成分を1成分ずつ
  const names = splitIngredients(text);
  const resolved = (
    await client.query<{ input: string; ingredient_id: string | null }>(`select * from resolve_ingredient_names($1::text[])`, [names])
  ).rows;
  const unmatched: string[] = [];
  for (let i = 0; i < names.length; i++) {
    const id = resolved[i]?.input === names[i] ? resolved[i].ingredient_id : null;
    if (!id) unmatched.push(names[i]);
    await client.query(
      `insert into product_version_ingredients (version_id, ingredient_id, display_order, source_text, verification_status)
       values ($1, $2, $3, $4, $5::verification_status)`,
      [version.id, id, i + 1, names[i], id ? (checked ? "verified" : "needs_review") : "unverified"],
    );
  }
  console.log(
    `  新しい版: 成分 ${names.length}件（辞典と一致 ${names.length - unmatched.length}件）${current ? "。前の版は非公開にしました" : ""}`,
  );

  if (publish && !product.takedown_at) {
    await client.query(`update brands set status = 'published' where id = $1 and status = 'draft' and takedown_at is null`, [brand.id]);
    await client.query(`update products set status = 'published' where id = $1 and status = 'draft'`, [product.id]);
  }
  return { unmatched };
}

async function main() {
  const args = parseArgs(process.argv.slice(2), ["dry-run", "publish", "allow-remote", "help"], ["file"]);
  const file = args.one("file");
  if (args.flag("help") || !file) {
    console.log("使い方: npm run import:package -- --file <CSV> [--dry-run] [--publish] [--allow-remote]");
    return;
  }
  const url = dbUrl(args.flag("allow-remote"));
  const dryRun = args.flag("dry-run");

  const textCsv = await readFile(file, "utf8");
  const rows = (parse(textCsv, { columns: true, skip_empty_lines: true, bom: true, trim: false }) as Row[]).map(
    (r, i) => ({ row: r, line: i + 2 }),
  );
  const header = Object.keys(rows[0]?.row ?? {});
  const missingCols = COLUMNS.filter((c) => !header.includes(c));
  if (rows.length && missingCols.length) throw new Error(`列が足りません: ${missingCols.join(", ")}（templates/package-transcription.csv の見出し行を使ってください）`);
  const target = rows.filter(({ row }) => !row.brand_name?.startsWith(EXAMPLE_MARK));
  if (target.length === 0) {
    console.log("取り込む行がありません（記入例の行は読み飛ばします）。");
    return;
  }
  const errors = target.flatMap(({ row, line }) => check(row, line));
  const slugs = target.map(({ row }) => row.product_slug.trim());
  const dup = slugs.filter((s, i) => slugs.indexOf(s) !== i);
  if (dup.length) errors.push(`同じ product_slug が2行以上あります: ${[...new Set(dup)].join(", ")}`);
  if (errors.length) throw new Error(`入力を直してください:\n${errors.join("\n")}`);

  const allUnmatched = new Map<string, string[]>();
  await withTransaction(url, dryRun, async (client) => {
    for (const { row } of target) {
      console.log(`- ${row.brand_name} ${row.product_name}（${row.product_slug}）`);
      const { unmatched } = await importRow(client, row, args.flag("publish"));
      if (unmatched.length) allUnmatched.set(row.product_slug, unmatched);
    }
  });

  if (allUnmatched.size) {
    console.log("\n成分辞典にない成分（商品ページでは点線で表示されます。辞典に足すか、別名に登録してください）:");
    for (const [slug, names] of allUnmatched) console.log(`- ${slug}: ${names.join("、")}`);
  }
  if (dryRun) {
    console.log("\n（--dry-run なので、DBは変えていません）");
  } else {
    console.log("\n取り込みが終わりました。");
    await purgeSiteCache();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
