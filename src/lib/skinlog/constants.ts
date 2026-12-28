// 肌ログで使う項目・表示名（DB の列名と画面の言葉の対応）

/** 肌の状態の6項目。1＝気にならない 〜 5＝とても気になる（数値が低いほど気にならない） */
export const SKIN_ITEMS = [
  { key: "dryness", label: "乾燥", hint: "つっぱり・粉ふき" },
  { key: "oiliness", label: "皮脂", hint: "テカり・べたつき" },
  { key: "pores", label: "毛穴", hint: "目立ち・詰まり" },
  { key: "irritation", label: "肌荒れ", hint: "ぶつぶつ・ざらつき" },
  { key: "redness", label: "赤み", hint: "ほてり・赤さ" },
  { key: "roughness", label: "ごわつき", hint: "かたさ・くすみ感" },
] as const;

export type SkinKey = (typeof SKIN_ITEMS)[number]["key"];
/** 未評価は null（0点にしない） */
export type SkinScores = Record<SkinKey, number | null>;

export const SKIN_SCALE_NOTE = "1＝気にならない 〜 5＝とても気になる";
export const EXPERIENCE_SCALE_NOTE = "1＝合わなかった 〜 5＝とても良かった";

export const SKIN_TYPE_LABEL = {
  dry: "乾燥肌",
  oily: "脂性肌",
  combination: "混合肌",
  normal: "普通肌",
  sensitive: "敏感肌（と感じる）",
  unknown: "わからない",
} as const;
export type SkinType = keyof typeof SKIN_TYPE_LABEL;

export const USAGE_TIMING_LABEL = { morning: "朝", night: "夜", both: "朝・夜" } as const;
export type UsageTiming = keyof typeof USAGE_TIMING_LABEL;

export const USAGE_FREQUENCY_LABEL = {
  daily: "毎日",
  several_per_week: "週に数回",
  weekly: "週に1回くらい",
  occasional: "ときどき",
  other: "そのほか",
} as const;
export type UsageFrequency = keyof typeof USAGE_FREQUENCY_LABEL;

export const USAGE_STATUS_LABEL = { using: "使用中", ended: "使用終了", stopped: "使用中止" } as const;
export type UsageStatus = keyof typeof USAGE_STATUS_LABEL;

export const REPURCHASE_LABEL = { yes: "また買いたい", maybe: "迷う", no: "買わない" } as const;
export type Repurchase = keyof typeof REPURCHASE_LABEL;

export const ENDING_REASON_LABEL = {
  used_up: "使い切った",
  texture: "使用感が好みでなかった",
  not_suited: "肌に合わないと感じた",
  switched: "ほかの商品に変えた",
  price: "価格",
  other: "そのほか",
} as const;
export type EndingReason = keyof typeof ENDING_REASON_LABEL;

/**
 * 同意文の版。文面を変えたら版を上げる（全員にもう一度同意をもらう）。
 * いまの文面は専門家の確認前の下書き。
 */
export const CONSENT_VERSION = "2026-12-31-draft";
export const CONSENT_KINDS = ["terms_privacy", "sensitive_info", "age_16_plus"] as const;
export type ConsentKind = (typeof CONSENT_KINDS)[number];

/** 本人の自己評価であることの注意書き（チャート・履歴の下に出す） */
export const SELF_REPORT_NOTE =
  "この記録はあなたの自己評価です。商品の効果を示すものではありません。肌の状態は季節や生活習慣によっても変わります。";

/** 自由記入欄（メモ）のそばに出す案内。肌ログは化粧品と肌の感じ方の記録で、健康の記録ではないため */
export const MEMO_HEALTH_NOTE = "病名や通院・治療、処方された薬のことは書かないでください。";
