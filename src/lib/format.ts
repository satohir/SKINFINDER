import type { ProductKind, SourceType, VerificationStatus } from "./types";

export const VERIFICATION_LABEL: Record<VerificationStatus, string> = {
  unverified: "未確認",
  needs_review: "要確認",
  verified: "確認済み",
  rejected: "差し戻し",
};

export const SOURCE_TYPE_LABEL: Record<SourceType, string> = {
  official_site: "メーカー公式サイト",
  package: "商品パッケージの表示",
  maker_permission: "メーカーの許可を得た情報",
  retailer: "販売店",
  government: "公的機関",
  literature: "文献",
  other: "その他",
};

export const PRODUCT_KIND_LABEL: Record<ProductKind, string> = {
  cosmetic: "化粧品",
  quasi_drug: "医薬部外品",
};

export function formatDate(iso: string | null | undefined): string {
  if (!iso) return "—";
  return new Intl.DateTimeFormat("ja-JP", {
    timeZone: "Asia/Tokyo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(iso));
}

export function formatYen(n: number): string {
  return `${new Intl.NumberFormat("ja-JP").format(n)}円`;
}

/** URL の検索パラメータ（string | string[] | undefined）を1つの文字列にする */
export function firstParam(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v)?.trim() ?? "";
}

/** 「グリセリン、BG」のような入力を成分名の配列にする（読点・カンマ区切り） */
export function splitNames(v: string): string[] {
  return v
    .split(/[、，,]+/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 10);
}
