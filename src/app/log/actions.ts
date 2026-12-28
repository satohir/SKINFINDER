"use server";

import { redirect } from "next/navigation";
import { requireUser, safeNext } from "@/lib/auth";
import {
  CONSENT_KINDS,
  CONSENT_VERSION,
  ENDING_REASON_LABEL,
  REPURCHASE_LABEL,
  SKIN_TYPE_LABEL,
  USAGE_FREQUENCY_LABEL,
  USAGE_TIMING_LABEL,
  type EndingReason,
  type Repurchase,
  type SkinType,
  type UsageFrequency,
  type UsageTiming,
} from "@/lib/skinlog/constants";
import {
  InputError,
  dbErrorMessage,
  hasAnyScore,
  isUuid,
  oneOf,
  pastDate,
  score,
  skinScores,
  text,
  uuidList,
  type FormState,
} from "@/lib/skinlog/form";

const keys = <T extends string>(o: Record<T, unknown>) => Object.keys(o) as T[];

function inputErrorOr(e: unknown): FormState {
  if (e instanceof InputError) return { error: e.message };
  throw e;
}

// ---------- 同意 ----------

export async function giveConsent(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase, user } = await requireUser("/log/consent");
  const missing = CONSENT_KINDS.filter((k) => fd.get(`agree_${k}`) !== "on");
  if (missing.length > 0) return { error: "3つの項目すべてに同意すると、肌ログを使えます。" };

  const { error } = await supabase.from("user_consents").upsert(
    CONSENT_KINDS.map((k) => ({ user_id: user.id, consent_kind: k, version: CONSENT_VERSION })),
    { onConflict: "user_id,consent_kind,version", ignoreDuplicates: true },
  );
  if (error) return { error: dbErrorMessage(error.message) };

  const next = fd.get("next");
  redirect(safeNext(typeof next === "string" ? next : null));
}

// ---------- 毎日の肌の記録 ----------

export async function saveDailyLog(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser("/log/record");
  let date: string;
  let scores: Record<string, number | null>;
  let memo: string | null;
  let used: string[];
  try {
    date = pastDate(fd, "date", "記録する日", true)!;
    scores = skinScores(fd);
    memo = text(fd, "memo", 1000, "メモ");
    used = uuidList(fd, "used");
  } catch (e) {
    return inputErrorOr(e);
  }
  if (!hasAnyScore(scores) && !memo) return { error: "肌の状態を1つ以上選ぶか、メモを書いてください。" };

  const { error } = await supabase.rpc("save_daily_skin_log", {
    p_date: date,
    p_scores: scores,
    p_memo: memo,
    p_history_ids: used,
  });
  if (error) return { error: dbErrorMessage(error.message) };
  redirect(`/log?saved=${date}`);
}

// ---------- 使用商品の登録 ----------

export async function createHistory(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser("/log/products/new");
  let payload: Record<string, unknown>;
  try {
    const productId = fd.get("product_id");
    const isCustom = fd.get("mode") === "custom";
    if (!isCustom && !isUuid(productId)) throw new InputError("商品を選んでください。");

    let custom: Record<string, unknown> | null = null;
    if (isCustom) {
      const productName = text(fd, "custom_product_name", 120, "商品名");
      if (!productName) throw new InputError("商品名を入力してください。");
      const categoryId = fd.get("custom_category_id");
      custom = {
        product_name: productName,
        brand_name: text(fd, "custom_brand_name", 80, "ブランド名"),
        category_id: typeof categoryId === "string" && /^\d{1,3}$/.test(categoryId) ? Number(categoryId) : null,
        ingredient_text: text(fd, "custom_ingredient_text", 5000, "全成分"),
      };
    }

    const startedAt = pastDate(fd, "started_at", "使用開始日", true)!;
    const purchasedAt = pastDate(fd, "purchased_at", "購入日", false);
    payload = {
      product_id: isCustom ? null : productId,
      custom,
      started_at: startedAt,
      purchased_at: purchasedAt,
      usage_timing: oneOf<UsageTiming>(fd, "usage_timing", keys(USAGE_TIMING_LABEL)),
      usage_frequency: oneOf<UsageFrequency>(fd, "usage_frequency", keys(USAGE_FREQUENCY_LABEL)),
      usage_frequency_note: text(fd, "usage_frequency_note", 80, "使用頻度のメモ"),
      usage_amount: text(fd, "usage_amount", 80, "使用量"),
      usage_method: text(fd, "usage_method", 500, "使い方"),
      memo: text(fd, "memo", 1000, "メモ"),
      start_scores: skinScores(fd),
      skin_type: oneOf<SkinType>(fd, "skin_type", keys(SKIN_TYPE_LABEL)),
    };
  } catch (e) {
    return inputErrorOr(e);
  }

  const { data, error } = await supabase.rpc("create_product_history", { p: payload });
  if (error) return { error: dbErrorMessage(error.message) };
  redirect(`/log/history/${data as string}?created=1`);
}

// ---------- 使用の終了と振り返り ----------

export async function endHistory(_prev: FormState, fd: FormData): Promise<FormState> {
  const id = fd.get("history_id");
  if (!isUuid(id)) return { error: "使用履歴が見つかりません。" };
  const { supabase } = await requireUser(`/log/history/${id}/end`);
  let payload: Record<string, unknown>;
  try {
    const status = oneOf(fd, "status", ["ended", "stopped"] as const);
    if (!status) throw new InputError("「使用終了」か「使用中止」を選んでください。");
    payload = {
      status,
      ended_at: pastDate(fd, "ended_at", "終了日", true),
      overall_rating: score(fd, "overall_rating"),
      end_scores: skinScores(fd),
      repurchase_intention: oneOf<Repurchase>(fd, "repurchase_intention", keys(REPURCHASE_LABEL)),
      ending_reason: oneOf<EndingReason>(fd, "ending_reason", keys(ENDING_REASON_LABEL)),
      ending_reason_note: text(fd, "ending_reason_note", 200, "理由のメモ"),
      change_note: text(fd, "change_note", 1000, "感じた変化"),
    };
  } catch (e) {
    return inputErrorOr(e);
  }

  const { error } = await supabase.rpc("end_product_history", { p_history_id: id, p: payload });
  if (error) return { error: dbErrorMessage(error.message) };
  redirect(`/log/history/${id}?ended=1`);
}

// ---------- 使用感 ----------

export async function saveExperience(_prev: FormState, fd: FormData): Promise<FormState> {
  const id = fd.get("history_id");
  if (!isUuid(id)) return { error: "使用履歴が見つかりません。" };
  const { supabase } = await requireUser(`/log/history/${id}/experience`);
  const scores: Record<string, number> = {};
  let textureNote: string | null;
  let changeNote: string | null;
  try {
    for (const [name] of fd.entries()) {
      const m = /^axis_(\d{1,3})$/.exec(name);
      if (!m) continue;
      const v = score(fd, name);
      if (v !== null) scores[m[1]] = v;
    }
    textureNote = text(fd, "texture_note", 500, "使用感のメモ");
    changeNote = text(fd, "change_note", 1000, "感じた変化");
  } catch (e) {
    return inputErrorOr(e);
  }
  if (Object.keys(scores).length === 0 && !textureNote && !changeNote) {
    return { error: "使用感を1つ以上選ぶか、メモを書いてください。" };
  }

  const { error } = await supabase.rpc("save_experience_log", {
    p_history_id: id,
    p_scores: scores,
    p_texture_note: textureNote,
    p_change_note: changeNote,
  });
  if (error) return { error: dbErrorMessage(error.message) };
  redirect(`/log/history/${id}?experience=1`);
}

// ---------- 使用履歴の削除 ----------

export async function deleteHistory(_prev: FormState, fd: FormData): Promise<FormState> {
  const id = fd.get("history_id");
  if (!isUuid(id)) return { error: "使用履歴が見つかりません。" };
  const { supabase } = await requireUser(`/log/history/${id}`);
  if (fd.get("confirm") !== "on") return { error: "削除する場合は、確認のチェックを入れてください。" };
  const { error } = await supabase.from("user_product_history").delete().eq("id", id);
  if (error) return { error: dbErrorMessage(error.message) };
  redirect("/log/histories?deleted=1");
}

// ---------- アカウント ----------

export async function deleteAccount(_prev: FormState, fd: FormData): Promise<FormState> {
  const { supabase } = await requireUser("/log/settings");
  if (fd.get("confirm_text") !== "削除する") {
    return { error: "確認のため「削除する」と入力してください。" };
  }
  const { error } = await supabase.rpc("delete_my_account");
  if (error) return { error: dbErrorMessage(error.message) };
  // ユーザーはもういないので、手元の Cookie だけ消す
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?account_deleted=1");
}

export async function signOut(): Promise<void> {
  const { supabase } = await requireUser("/log");
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login?signed_out=1");
}
