// 肌ログの「本人以外は見られない・書けない」を、実際の API（Supabase Auth + REST）で確かめるテスト。
//
//   npm run test:rls
//
// ローカルの Supabase（npx supabase start、メール確認なしの既定設定）で動かす前提です。
// テスト用のユーザーを2人作り、最後にアカウント削除で消します（本番の Supabase には向けないこと）。
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env.local");
} catch {
  // 環境変数で渡してもよい
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
if (!url || !key) {
  console.error("NEXT_PUBLIC_SUPABASE_URL と NEXT_PUBLIC_SUPABASE_ANON_KEY が読めません（npm run env:check で確認できます）。");
  process.exit(1);
}
if (!/^https?:\/\/(127\.0\.0\.1|localhost)(:\d+)?/.test(url) && !process.argv.includes("--allow-remote")) {
  console.error(`接続先が ${url} です。テスト用のユーザーを作るため、ローカル以外には --allow-remote を付けない限り実行しません。`);
  process.exit(1);
}

const client = () => createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });

let failures = 0;
function check(name: string, ok: boolean, detail = "") {
  console.log(`${ok ? "✓" : "✗"} ${name}${!ok && detail ? `  … ${detail}` : ""}`);
  if (!ok) failures++;
}

async function newUser(label: string) {
  const db = client();
  const email = `rls-${label}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}@example.com`;
  const password = `pw-${Math.random().toString(36).slice(2)}-Aa1`;
  const { data, error } = await db.auth.signUp({ email, password });
  if (error) throw new Error(`ユーザー ${label} を作れませんでした: ${error.message}`);
  if (!data.session) {
    throw new Error("登録後にログイン状態になりませんでした。メール確認が必要な設定では動きません（ローカルの既定設定で実行してください）。");
  }
  return { db, id: data.user!.id, email, password };
}

const PERSONAL_TABLES = [
  "profiles",
  "user_consents",
  "user_custom_products",
  "user_product_history",
  "skin_condition_logs",
  "skin_log_usages",
  "product_experience_logs",
  "experience_scores",
  "product_reviews",
] as const;

async function countRows(db: SupabaseClient, table: string) {
  const { data, error } = await db.from(table).select("*");
  return { n: data?.length ?? 0, error: error?.message };
}

async function main() {
  const anon = client();
  const a = await newUser("a");
  const b = await newUser("b");
  console.log(`テスト用ユーザー A・B を作りました\n`);

  // ---- A が記録をつくる ----
  const { data: products } = await a.db.from("products").select("id").limit(1);
  const productId = products?.[0]?.id as string | undefined;

  const consent = await a.db.from("user_consents").insert([
    { user_id: a.id, consent_kind: "terms_privacy", version: "test" },
    { user_id: a.id, consent_kind: "sensitive_info", version: "test" },
    { user_id: a.id, consent_kind: "age_16_plus", version: "test" },
  ]);
  check("A：同意を記録できる", !consent.error, consent.error?.message);

  const hist = await a.db.rpc("create_product_history", {
    p: productId
      ? { product_id: productId, started_at: "2026-12-01", usage_timing: "both", start_scores: { dryness: 4, oiliness: 2 }, skin_type: "dry" }
      : { custom: { product_name: "テスト用の商品" }, started_at: "2026-12-01", start_scores: { dryness: 4 } },
  });
  check("A：使用商品を登録できる（使用開始時の肌つき）", !hist.error && !!hist.data, hist.error?.message);
  const historyId = hist.data as string;

  const custom = await a.db.rpc("create_product_history", {
    p: { custom: { product_name: "Aだけの商品", brand_name: "テスト" }, started_at: "2026-12-10" },
  });
  check("A：公開DBにない商品を自分用に登録できる", !custom.error, custom.error?.message);

  const daily = await a.db.rpc("save_daily_skin_log", {
    p_date: "2026-12-20",
    p_scores: { dryness: 2, oiliness: 3 },
    p_memo: "テストのメモ",
    p_history_ids: [historyId],
  });
  check("A：毎日の肌を記録できる（使ったもの付き）", !daily.error, daily.error?.message);
  const again = await a.db.rpc("save_daily_skin_log", {
    p_date: "2026-12-20",
    p_scores: { dryness: 1 },
    p_memo: null,
    p_history_ids: [],
  });
  const sameDay = await a.db.from("skin_condition_logs").select("id, dryness, oiliness, memo").eq("kind", "daily").eq("recorded_on", "2026-12-20");
  check(
    "A：同じ日に保存し直すと1件に上書きされる",
    !again.error && sameDay.data?.length === 1 && sameDay.data[0].dryness === 1 && sameDay.data[0].memo === null,
    again.error?.message ?? JSON.stringify(sameDay.data),
  );
  check("A：未入力の項目は 0 ではなく未評価（null）のまま", sameDay.data?.[0]?.oiliness === null, JSON.stringify(sameDay.data));
  await a.db.rpc("save_daily_skin_log", { p_date: "2026-12-21", p_scores: { pores: 3 }, p_memo: null, p_history_ids: [historyId] });

  const exp = await a.db.rpc("save_experience_log", { p_history_id: historyId, p_scores: { "1": 4, "2": 5 }, p_texture_note: "軽い" });
  check("A：使用感を記録できる", !exp.error, exp.error?.message);

  const second = await a.db.rpc("create_product_history", {
    p: productId ? { product_id: productId, started_at: "2026-12-15" } : { custom: { product_name: "テスト用の商品" }, started_at: "2026-12-15" },
  });
  check("A：同じ商品にもう一つ使用期間を登録できる（買い直し）", !second.error, second.error?.message);

  const end = await a.db.rpc("end_product_history", {
    p_history_id: historyId,
    p: { status: "ended", ended_at: "2026-12-22", overall_rating: 4, end_scores: { dryness: 2 }, repurchase_intention: "yes", ending_reason: "used_up" },
  });
  check("A：使用を終了して振り返りを残せる", !end.error, end.error?.message);
  const badEnd = await a.db.rpc("end_product_history", {
    p_history_id: second.data,
    p: { status: "ended", ended_at: "2026-12-01", overall_rating: 3 },
  });
  check("A：開始日より前の終了日は保存できない", !!badEnd.error);

  // ---- 匿名（未ログイン）からは何も見えない・書けない ----
  for (const t of PERSONAL_TABLES) {
    const r = await countRows(anon, t);
    check(`未ログイン：${t} が見えない`, r.n === 0);
  }
  const anonWrite = await anon.rpc("save_daily_skin_log", { p_date: "2026-12-20", p_scores: { dryness: 1 }, p_memo: null, p_history_ids: [] });
  check("未ログイン：記録を保存できない", !!anonWrite.error);

  // ---- B から A のデータは見えない ----
  for (const t of PERSONAL_TABLES) {
    const r = await countRows(b.db, t);
    check(`B：A の ${t} が見えない`, r.n === 0, r.error ?? `${r.n}件見えた`);
  }
  const freq = await b.db.rpc("my_frequent_ingredients", { max_rows: 5 });
  check("B：よく使う成分に A の分が混ざらない", !freq.error && (freq.data ?? []).length === 0, freq.error?.message);

  // ---- B から A のデータを書き換えられない ----
  await b.db.from("user_product_history").update({ memo: "Bが書き換え" }).eq("id", historyId);
  await b.db.from("user_product_history").delete().eq("id", historyId);
  const stillThere = await a.db.from("user_product_history").select("id, memo").eq("id", historyId);
  check("B：A の使用履歴を書き換え・削除できない", stillThere.data?.length === 1 && stillThere.data[0].memo !== "Bが書き換え");

  const bEnd = await b.db.rpc("end_product_history", { p_history_id: historyId, p: { status: "stopped", ended_at: "2026-12-23" } });
  check("B：A の使用履歴を終了させられない", !!bEnd.error);
  const bUse = await b.db.rpc("save_daily_skin_log", { p_date: "2026-12-20", p_scores: { dryness: 1 }, p_memo: null, p_history_ids: [historyId] });
  check("B：自分の記録に A の使用履歴をひもづけられない", !!bUse.error);
  const bExp = await b.db.rpc("save_experience_log", { p_history_id: historyId, p_scores: { "1": 1 } });
  check("B：A の使用履歴に使用感を書き込めない", !!bExp.error);
  const bInsert = await b.db.from("skin_condition_logs").insert({ user_id: a.id, kind: "daily", recorded_on: "2026-12-24", dryness: 5 });
  check("B：A になりすまして記録を作れない", !!bInsert.error);
  const bConsent = await b.db.from("user_consents").insert({ user_id: a.id, consent_kind: "terms_privacy", version: "x" });
  check("B：A の同意を作れない", !!bConsent.error);
  const aExp = await a.db.from("product_experience_logs").select("id").limit(1);
  const bScore = await b.db.from("experience_scores").insert({ experience_id: aExp.data?.[0]?.id, axis_id: 3, score: 1 });
  check("B：A の使用感に点数を足せない", !!bScore.error);
  const aDays = await a.db.from("skin_condition_logs").select("id").eq("kind", "daily");
  check("A：自分の記録は B の操作のあとも残っている", (aDays.data?.length ?? 0) === 2);

  // ---- アカウント削除（全削除） ----
  const del = await a.db.rpc("delete_my_account");
  check("A：アカウントを削除できる", !del.error, del.error?.message);
  const relogin = await client().auth.signInWithPassword({ email: a.email, password: a.password });
  check("A：削除後はログインできない", !!relogin.error);
  const delB = await b.db.rpc("delete_my_account");
  check("B：アカウントを削除できる（後片づけ）", !delB.error, delB.error?.message);

  console.log(failures === 0 ? "\nすべて通りました。" : `\n${failures}件 失敗しました。`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((e) => {
  console.error(e instanceof Error ? e.message : e);
  process.exit(1);
});
