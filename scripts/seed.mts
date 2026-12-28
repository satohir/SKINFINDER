/**
 * 開発用データ（CSV）をローカルの Supabase（PostgreSQL）に取り込むスクリプト。
 *
 *   npm run db:seed                         # ./seed-data の CSV を取り込む
 *   npm run db:seed -- --dir ../data        # CSV の場所を指定
 *   npm run db:seed -- --publish            # 取り込んだ商品・成分を「公開中」にする（ローカル確認用）
 *
 * - 接続先は DATABASE_URL（未設定ならローカル Supabase の既定値）。
 * - 誤ってクラウドのDBに書かないよう、localhost 以外には --allow-remote がない限り接続しない。
 * - id は CSV の固定 UUID を使い、同じ id があれば上書き（何度実行しても同じ結果）。
 *   古い行を消して入れ直したいときは `npx supabase db reset` のあとに実行する。
 * - 公開状態（status）は、すでにDBにある行では上書きしない。削除依頼などで非公開にした商品
 *   （takedown_at が入っている商品・ブランド）は、--publish を付けても公開に戻さない。
 */
import { readFile, access } from "node:fs/promises";
import path from "node:path";
import { parse } from "csv-parse/sync";
import pg from "pg";
import { poolConfig } from "./lib/db.mts";

type Row = Record<string, string>;

interface TableSpec {
  table: string;
  file: string;
  /** 既にある行と衝突したときの扱い */
  conflict: { target: string; update: boolean };
  required: boolean;
}

/**
 * すでにDBにある行では上書きしない列。
 * - status：公開・非公開はDB側の判断（削除依頼で非公開にした、など）を優先する
 * - is_current：パッケージ転記の版に置き換えた商品で、CSVの古い版が現行版に戻らないようにする
 */
const KEEP_ON_UPDATE: Record<string, string[]> = {
  brands: ["status"],
  products: ["status"],
  ingredients: ["status"],
  product_versions: ["is_current"],
};

// 外部キーの順に並べる
const TABLES: TableSpec[] = [
  { table: "sources", file: "sources.csv", conflict: { target: "id", update: true }, required: true },
  { table: "brands", file: "brands.csv", conflict: { target: "id", update: true }, required: true },
  { table: "categories", file: "categories.csv", conflict: { target: "id", update: true }, required: true },
  { table: "products", file: "products.csv", conflict: { target: "id", update: true }, required: true },
  { table: "product_versions", file: "product_versions.csv", conflict: { target: "id", update: true }, required: true },
  { table: "ingredients", file: "ingredients.csv", conflict: { target: "id", update: true }, required: true },
  { table: "ingredient_aliases", file: "ingredient_aliases.csv", conflict: { target: "id", update: true }, required: false },
  { table: "ingredient_sources", file: "ingredient_sources.csv", conflict: { target: "ingredient_id, source_id, field", update: false }, required: false },
  { table: "product_version_ingredients", file: "product_version_ingredients.csv", conflict: { target: "id", update: true }, required: true },
  { table: "product_prices", file: "product_prices.csv", conflict: { target: "id", update: true }, required: false },
];

const DEFAULT_DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const IDENT = /^[a-z_][a-z0-9_]*$/;
const BATCH = 300;

function parseArgs(argv: string[]) {
  const args = { dir: "seed-data", publish: false, allowRemote: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === "--dir") args.dir = argv[++i] ?? args.dir;
    else if (a === "--publish") args.publish = true;
    else if (a === "--allow-remote") args.allowRemote = true;
    else if (a === "--help" || a === "-h") {
      console.log("使い方: npm run db:seed -- [--dir <CSVのフォルダ>] [--publish] [--allow-remote]");
      process.exit(0);
    } else {
      throw new Error(`知らないオプションです: ${a}`);
    }
  }
  return args;
}

async function exists(p: string) {
  try {
    await access(p);
    return true;
  } catch {
    return false;
  }
}

async function readCsv(file: string): Promise<{ columns: string[]; rows: Row[] }> {
  const text = await readFile(file, "utf8");
  const rows = parse(text, { columns: true, skip_empty_lines: true, bom: true }) as Row[];
  const firstLine = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? "";
  const columns = (parse(firstLine) as string[][])[0] ?? [];
  for (const c of columns) {
    if (!IDENT.test(c)) throw new Error(`${path.basename(file)}: 列名が不正です: ${c}`);
  }
  return { columns, rows };
}

async function upsert(client: pg.PoolClient, spec: TableSpec, columns: string[], rows: Row[]) {
  const cols = columns.map((c) => `"${c}"`).join(", ");
  const targetCols = spec.conflict.target.split(",").map((s) => s.trim());
  const keep = KEEP_ON_UPDATE[spec.table] ?? [];
  const updateCols = columns.filter((c) => !targetCols.includes(c) && !keep.includes(c));
  const onConflict =
    spec.conflict.update && updateCols.length > 0
      ? `on conflict (${spec.conflict.target}) do update set ${updateCols
          .map((c) => `"${c}" = excluded."${c}"`)
          .join(", ")}`
      : `on conflict (${spec.conflict.target}) do nothing`;

  for (let start = 0; start < rows.length; start += BATCH) {
    const chunk = rows.slice(start, start + BATCH);
    const values: (string | null)[] = [];
    const tuples = chunk.map((row, r) => {
      const ph = columns.map((c, k) => {
        const v = row[c];
        values.push(v === undefined || v === "" ? null : v);
        return `$${r * columns.length + k + 1}`;
      });
      return `(${ph.join(", ")})`;
    });
    await client.query(`insert into "${spec.table}" (${cols}) values ${tuples.join(", ")} ${onConflict}`, values);
  }
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const dir = path.resolve(args.dir);
  const dbUrl = process.env.DATABASE_URL || DEFAULT_DB_URL;
  const host = new URL(dbUrl).hostname;

  if (!LOCAL_HOSTS.has(host) && !args.allowRemote) {
    throw new Error(
      `接続先が手元のDBではありません（${host}）。開発用データをクラウドに入れないよう止めました。` +
        "本当に入れる場合だけ --allow-remote を付けてください。",
    );
  }

  const missing: string[] = [];
  for (const t of TABLES) {
    if (t.required && !(await exists(path.join(dir, t.file)))) missing.push(t.file);
  }
  if (missing.length > 0) {
    throw new Error(`${dir} に必要なCSVがありません: ${missing.join(", ")}（README の「開発用データ」を参照）`);
  }

  const pool = new pg.Pool(poolConfig(dbUrl));
  const client = await pool.connect();
  try {
    await client.query("begin");
    for (const spec of TABLES) {
      const file = path.join(dir, spec.file);
      if (!(await exists(file))) {
        console.log(`- ${spec.table}: ${spec.file} がないため飛ばしました`);
        continue;
      }
      const { columns, rows } = await readCsv(file);
      await upsert(client, spec, columns, rows);
      console.log(`- ${spec.table}: ${rows.length}行`);
    }
    if (args.publish) {
      // 削除依頼などで非公開にしたもの（takedown_at あり）は公開に戻さない
      for (const t of ["brands", "products"]) {
        const r = await client.query(
          `update "${t}" set status = 'published' where status = 'draft' and takedown_at is null`,
        );
        console.log(`- ${t}: ${r.rowCount}件を公開中にしました（ローカル確認用）`);
      }
      const r = await client.query(`update "ingredients" set status = 'published' where status = 'draft'`);
      console.log(`- ingredients: ${r.rowCount}件を公開中にしました（ローカル確認用）`);
      const held = await client.query(`select count(*)::int as n from products where takedown_at is not null`);
      if (held.rows[0]?.n) console.log(`- 非公開にした商品 ${held.rows[0].n}件は公開に戻していません（npm run takedown -- --list）`);
    }
    await client.query("commit");
    console.log("取り込みが終わりました。");
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((e: unknown) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
