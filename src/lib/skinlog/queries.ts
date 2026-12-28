// 肌ログのデータ取得。すべてログイン中の本人として読む（RLS で本人の行だけが返る）。
// 個人のデータなので "use cache" は使わない（リクエストのたびに読む）。
import type { SupabaseClient } from "@supabase/supabase-js";
import { SKIN_ITEMS, type SkinScores, type UsageStatus, type UsageTiming } from "./constants";
import { addDays, monthInfo, todayJst } from "./dates";

type Db = SupabaseClient;

function fail(what: string, message: string): never {
  throw new Error(`${what}の読み込みに失敗しました: ${message}`);
}

// ---------- 型 ----------

export interface HistoryRow {
  id: string;
  product_id: string | null;
  custom_product_id: string | null;
  purchased_at: string | null;
  started_at: string;
  ended_at: string | null;
  status: UsageStatus;
  usage_timing: UsageTiming | null;
  usage_frequency: string | null;
  usage_frequency_note: string | null;
  usage_amount: string | null;
  usage_method: string | null;
  overall_rating: number | null;
  memo: string | null;
  created_at: string;
  product: { name: string; slug: string; status: string; brand: { name: string } | null; category: { name: string } | null } | null;
  custom: {
    brand_name: string | null;
    product_name: string;
    ingredient_text: string | null;
    category: { name: string } | null;
  } | null;
}

export interface SkinLog extends SkinScores {
  id: string;
  kind: "start" | "daily" | "end";
  recorded_on: string;
  memo: string | null;
  skin_type?: string | null;
  history_id?: string | null;
}

export interface DailyLogWithUsages extends SkinLog {
  usages: { history_id: string }[];
}

export interface ExperienceAxis {
  id: number;
  code: string;
  label: string;
}

export interface ExperienceLog {
  id: string;
  recorded_at: string;
  texture_note: string | null;
  change_note: string | null;
  memo: string | null;
  scores: { axis_id: number; score: number }[];
}

export interface Review {
  repurchase_intention: string | null;
  ending_reason: string | null;
  ending_reason_note: string | null;
  change_note: string | null;
  review_text: string | null;
}

const HISTORY_SELECT = `id, product_id, custom_product_id, purchased_at, started_at, ended_at, status, usage_timing,
  usage_frequency, usage_frequency_note, usage_amount, usage_method, overall_rating, memo, created_at,
  product:products(name, slug, status, brand:brands(name), category:categories(name)),
  custom:user_custom_products(brand_name, product_name, ingredient_text, category:categories(name))`;

const SKIN_COLS = SKIN_ITEMS.map((i) => i.key).join(", ");
const LOG_SELECT = `id, kind, recorded_on, memo, ${SKIN_COLS}`;

/** 商品名・ブランド・カテゴリ（公開DBの商品か、本人が入力した商品か） */
export function historyLabel(h: Pick<HistoryRow, "product" | "custom">) {
  if (h.product) {
    return { name: h.product.name, brand: h.product.brand?.name ?? null, category: h.product.category?.name ?? null };
  }
  return {
    name: h.custom?.product_name ?? "（商品名なし）",
    brand: h.custom?.brand_name ?? null,
    category: h.custom?.category?.name ?? null,
  };
}

/** 6項目の平均（未評価を除く）。1つも入っていなければ null */
export function skinAverage(log: Partial<SkinScores>): number | null {
  const vals = SKIN_ITEMS.map((i) => log[i.key]).filter((v): v is number => typeof v === "number");
  if (vals.length === 0) return null;
  return vals.reduce((a, b) => a + b, 0) / vals.length;
}

// ---------- 使用履歴 ----------

export async function listHistories(db: Db): Promise<HistoryRow[]> {
  const { data, error } = await db
    .from("user_product_history")
    .select(HISTORY_SELECT)
    .order("started_at", { ascending: false })
    .order("created_at", { ascending: false });
  if (error) fail("使用履歴", error.message);
  return (data ?? []) as unknown as HistoryRow[];
}

/** その日に使っていた（使用期間に入っている）商品 */
export async function historiesActiveOn(db: Db, date: string): Promise<HistoryRow[]> {
  const { data, error } = await db
    .from("user_product_history")
    .select(HISTORY_SELECT)
    .lte("started_at", date)
    .or(`ended_at.is.null,ended_at.gte.${date}`)
    .order("started_at", { ascending: true });
  if (error) fail("使用中の商品", error.message);
  return (data ?? []) as unknown as HistoryRow[];
}

export async function getHistory(db: Db, id: string): Promise<HistoryRow | null> {
  const { data, error } = await db.from("user_product_history").select(HISTORY_SELECT).eq("id", id).maybeSingle();
  if (error) fail("使用履歴", error.message);
  return (data ?? null) as unknown as HistoryRow | null;
}

// ---------- 1日の記録 ----------

export async function getDailyLog(db: Db, date: string): Promise<DailyLogWithUsages | null> {
  const { data, error } = await db
    .from("skin_condition_logs")
    .select(`${LOG_SELECT}, usages:skin_log_usages(history_id)`)
    .eq("kind", "daily")
    .eq("recorded_on", date)
    .maybeSingle();
  if (error) fail("肌の記録", error.message);
  return (data ?? null) as unknown as DailyLogWithUsages | null;
}

export async function dailyLogsBetween(db: Db, from: string, to: string): Promise<DailyLogWithUsages[]> {
  const { data, error } = await db
    .from("skin_condition_logs")
    .select(`${LOG_SELECT}, usages:skin_log_usages(history_id)`)
    .eq("kind", "daily")
    .gte("recorded_on", from)
    .lte("recorded_on", to)
    .order("recorded_on", { ascending: true });
  if (error) fail("肌の記録", error.message);
  return (data ?? []) as unknown as DailyLogWithUsages[];
}

// ---------- MY PAGE ----------

export async function getMyPage(db: Db, ym: string) {
  const today = todayJst();
  const m = monthInfo(ym);

  const [histories, monthLogs, latestRes, countRes, recentRes, freqRes] = await Promise.all([
    listHistories(db),
    dailyLogsBetween(db, m.start, m.end),
    db.from("skin_condition_logs").select(LOG_SELECT).eq("kind", "daily").order("recorded_on", { ascending: false }).limit(1),
    db.from("skin_condition_logs").select("id", { count: "exact", head: true }).eq("kind", "daily"),
    db
      .from("skin_condition_logs")
      .select(`${LOG_SELECT}, usages:skin_log_usages(history_id)`)
      .eq("kind", "daily")
      .order("recorded_on", { ascending: false })
      .limit(5),
    db.rpc("my_frequent_ingredients", { max_rows: 5 }),
  ]);
  for (const r of [latestRes, countRes, recentRes, freqRes]) if (r.error) fail("肌ログ", r.error.message);

  const latest = ((latestRes.data ?? [])[0] ?? null) as unknown as SkinLog | null;
  const recentLogs = (recentRes.data ?? []) as unknown as DailyLogWithUsages[];
  const frequent = (freqRes.data ?? []) as {
    ingredient_id: string;
    display_name: string;
    product_count: number;
    total_products: number;
  }[];

  return {
    today,
    month: m,
    histories,
    monthLogs,
    latest,
    loggedToday: latest?.recorded_on === today,
    recordedDays: countRes.count ?? 0,
    recentLogs,
    frequent,
  };
}

// ---------- 使用履歴の詳細 ----------

export async function getHistoryDetail(db: Db, id: string) {
  const history = await getHistory(db, id);
  if (!history) return null;

  const periodEnd = history.ended_at ?? todayJst();
  const [startEndRes, usedRes, periodRes, expRes, axesRes, reviewRes] = await Promise.all([
    db.from("skin_condition_logs").select(`${LOG_SELECT}, skin_type`).eq("history_id", id).in("kind", ["start", "end"]),
    db
      .from("skin_log_usages")
      .select(`skin_log:skin_condition_logs(${LOG_SELECT})`)
      .eq("history_id", id),
    db
      .from("skin_condition_logs")
      .select(LOG_SELECT)
      .eq("kind", "daily")
      .gte("recorded_on", addDays(history.started_at, 1))
      .lte("recorded_on", periodEnd)
      .order("recorded_on", { ascending: false })
      .limit(1),
    db
      .from("product_experience_logs")
      .select("id, recorded_at, texture_note, change_note, memo, scores:experience_scores(axis_id, score)")
      .eq("history_id", id)
      .order("recorded_at", { ascending: false }),
    db.from("experience_axes").select("id, code, label").is("category_id", null).eq("is_active", true).order("sort_order"),
    db
      .from("product_reviews")
      .select("repurchase_intention, ending_reason, ending_reason_note, change_note, review_text")
      .eq("history_id", id)
      .maybeSingle(),
  ]);
  for (const r of [startEndRes, usedRes, periodRes, expRes, axesRes, reviewRes]) if (r.error) fail("使用履歴", r.error.message);

  const startEnd = (startEndRes.data ?? []) as unknown as SkinLog[];
  const startLog = startEnd.find((l) => l.kind === "start") ?? null;
  const endLog = startEnd.find((l) => l.kind === "end") ?? null;

  const usedLogs = ((usedRes.data ?? []) as unknown as { skin_log: SkinLog | null }[])
    .map((u) => u.skin_log)
    .filter((l): l is SkinLog => !!l)
    .sort((a, b) => (a.recorded_on < b.recorded_on ? 1 : -1));
  const latestInPeriod = ((periodRes.data ?? [])[0] ?? null) as unknown as SkinLog | null;

  // 比べる相手：終了時の振り返り → この商品を使った日の記録（3項目以上入っている最新の日。なければ最新の日）
  // → 使用期間中の最新の記録
  const usedAfterStart = usedLogs.filter((l) => l.recorded_on > history.started_at);
  const ratedCount = (l: SkinLog) => SKIN_ITEMS.filter((i) => l[i.key] != null).length;
  const usedPick = usedAfterStart.find((l) => ratedCount(l) >= 3) ?? usedAfterStart[0] ?? null;
  const compareLog: SkinLog | null = endLog ?? usedPick ?? latestInPeriod;
  const compareKind: "end" | "used" | "period" | null = endLog ? "end" : usedPick ? "used" : latestInPeriod ? "period" : null;

  return {
    history,
    startLog,
    endLog,
    compareLog,
    compareKind,
    usedLogs,
    experiences: (expRes.data ?? []) as unknown as ExperienceLog[],
    axes: (axesRes.data ?? []) as ExperienceAxis[],
    review: (reviewRes.data ?? null) as Review | null,
  };
}

export async function getExperienceAxes(db: Db): Promise<ExperienceAxis[]> {
  const { data, error } = await db
    .from("experience_axes")
    .select("id, code, label")
    .is("category_id", null)
    .eq("is_active", true)
    .order("sort_order");
  if (error) fail("使用感の項目", error.message);
  return (data ?? []) as ExperienceAxis[];
}

// ---------- 同意 ----------

export async function getConsents(db: Db, version: string): Promise<string[]> {
  const { data, error } = await db.from("user_consents").select("consent_kind").eq("version", version);
  if (error) fail("同意の記録", error.message);
  return (data ?? []).map((r) => r.consent_kind as string);
}
