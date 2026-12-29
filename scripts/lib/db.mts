/**
 * 管理用スクリプト（takedown / import-package）で共通に使う、DBへの接続と小さな道具。
 *
 * - 接続先は DATABASE_URL（未設定ならローカル Supabase の既定値）。
 * - localhost 以外（クラウドのDB）には --allow-remote を付けたときだけ接続する。
 */
import pg from "pg";

export const DEFAULT_DB_URL = "postgresql://postgres:postgres@127.0.0.1:54322/postgres";
const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);

export function dbUrl(allowRemote: boolean): string {
  const url = process.env.DATABASE_URL || DEFAULT_DB_URL;
  const host = new URL(url).hostname;
  if (!LOCAL_HOSTS.has(host) && !allowRemote) {
    throw new Error(
      `接続先が手元のDBではありません（${host}）。クラウドのDBを変えるときだけ --allow-remote を付けてください。`,
    );
  }
  return url;
}

export function isLocal(url: string): boolean {
  return LOCAL_HOSTS.has(new URL(url).hostname);
}

/**
 * pg の接続設定。クラウド（Supabase）には暗号化して接続する。
 * Supabase の証明書は Supabase 独自の認証局のため、接続文字列に sslmode がなければ、
 * 暗号化はしつつ証明書の検証は省く（node-postgres で Supabase につなぐときの一般的な設定）。
 * 検証まで行いたいときは、接続文字列に sslmode と sslrootcert を書けばそちらが優先される。
 */
export function poolConfig(url: string): pg.PoolConfig {
  if (isLocal(url) || /[?&]sslmode=/.test(url)) return { connectionString: url };
  return { connectionString: url, ssl: { rejectUnauthorized: false } };
}

/** トランザクションの中で処理する。dryRun のときは最後に取り消す */
export async function withTransaction<T>(
  url: string,
  dryRun: boolean,
  fn: (client: pg.PoolClient) => Promise<T>,
): Promise<T> {
  const pool = new pg.Pool(poolConfig(url));
  const client = await pool.connect();
  try {
    await client.query("begin");
    const result = await fn(client);
    if (dryRun) {
      await client.query("rollback");
    } else {
      await client.query("commit");
    }
    return result;
  } catch (e) {
    await client.query("rollback");
    throw e;
  } finally {
    client.release();
    await pool.end();
  }
}

/** 変更の記録（change_logs）。管理画面ができるまでは、スクリプトからの変更をここに残す */
export async function logChange(
  client: pg.PoolClient,
  table: string,
  recordId: string,
  action: "insert" | "update" | "delete",
  before: unknown,
  after: unknown,
) {
  await client.query(
    `insert into change_logs (table_name, record_id, action, before_data, after_data) values ($1, $2, $3, $4, $5)`,
    [table, recordId, action, before == null ? null : JSON.stringify(before), after == null ? null : JSON.stringify(after)],
  );
}

/**
 * 公開中のサイトのキャッシュを消す（POST /api/revalidate）。
 * NEXT_PUBLIC_SITE_URL と REVALIDATE_SECRET がそろっているときだけ動く。失敗しても DB の変更は取り消さない。
 */
export async function purgeSiteCache(): Promise<void> {
  const site = process.env.NEXT_PUBLIC_SITE_URL?.trim().replace(/\/+$/, "");
  const secret = process.env.REVALIDATE_SECRET?.trim();
  if (!site || !secret) {
    console.log(
      "・サイトのキャッシュは消していません（NEXT_PUBLIC_SITE_URL と REVALIDATE_SECRET が未設定）。" +
        "公開中のサイトでは、設定するか、Vercel で再デプロイしてください。手元の npm run dev は数分で反映されます。",
    );
    return;
  }
  try {
    const res = await fetch(`${site}/api/revalidate`, {
      method: "POST",
      headers: { authorization: `Bearer ${secret}` },
    });
    if (res.ok) console.log(`・${site} のキャッシュを消しました。`);
    else console.log(`・キャッシュを消せませんでした（${res.status}）。Vercel で再デプロイしてください。`);
  } catch (e) {
    console.log(`・キャッシュを消せませんでした（${e instanceof Error ? e.message : e}）。Vercel で再デプロイしてください。`);
  }
}

/** --name value 形式の引数を読む（同じ名前を複数回書ける） */
export function parseArgs(argv: string[], flags: string[], options: string[]) {
  const values: Record<string, string[]> = {};
  const on = new Set<string>();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (!a.startsWith("--")) throw new Error(`引数の書き方が違います: ${a}`);
    const name = a.slice(2);
    if (flags.includes(name)) on.add(name);
    else if (options.includes(name)) {
      const v = argv[++i];
      if (v === undefined || v.startsWith("--")) throw new Error(`--${name} のあとに値を書いてください`);
      (values[name] ??= []).push(v);
    } else throw new Error(`知らないオプションです: ${a}`);
  }
  return { flag: (n: string) => on.has(n), all: (n: string) => values[n] ?? [], one: (n: string) => values[n]?.at(-1) };
}
