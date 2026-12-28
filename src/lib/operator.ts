// 運営者情報・連絡先・規約類で使う値。公開前に .env.local（本番は Vercel の環境変数）で埋める。
// 未設定の値は、画面に「［未設定：…］」と目立つ形で出る（<Fill> コンポーネント）。勝手な値は入れない。

function env(v: string | undefined): string | null {
  const s = v?.trim();
  return s ? s : null;
}

export const OPERATOR = {
  /** 運営者の氏名または屋号・会社名 */
  name: env(process.env.NEXT_PUBLIC_OPERATOR_NAME),
  /** 運営者の住所（個人運営で公開しない場合は空のまま。プライバシーポリシーには「請求があれば遅滞なく回答」と出る） */
  address: env(process.env.NEXT_PUBLIC_OPERATOR_ADDRESS),
  /** 問い合わせ・削除依頼の受付用メールアドレス */
  contactEmail: env(process.env.NEXT_PUBLIC_CONTACT_EMAIL),
  /** 削除依頼の受付フォームの URL（Google フォームなど。なければメールだけ） */
  takedownFormUrl: env(process.env.NEXT_PUBLIC_TAKEDOWN_FORM_URL),
} as const;

export const HOSTING = {
  /** Supabase のプロジェクトのリージョン（例：Northeast Asia (Tokyo)） */
  supabaseRegion: env(process.env.NEXT_PUBLIC_SUPABASE_REGION),
  /** Vercel の関数の実行リージョン（例：Tokyo, Japan (hnd1)） */
  vercelRegion: env(process.env.NEXT_PUBLIC_VERCEL_REGION),
} as const;

export const LEGAL = {
  /** 規約類の制定日（例：2027年1月10日） */
  effectiveDate: env(process.env.NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE),
  /** 合意管轄の裁判所（例：東京地方裁判所） */
  court: env(process.env.NEXT_PUBLIC_LEGAL_COURT),
  /** アカウント削除後、バックアップに残る期間（例：7日） */
  backupRetention: env(process.env.NEXT_PUBLIC_BACKUP_RETENTION),
  /** 参加しているアフィリエイトのサービス名（読点区切り。例：楽天アフィリエイト、もしもアフィリエイト） */
  affiliatePrograms: (env(process.env.NEXT_PUBLIC_AFFILIATE_PROGRAMS) ?? "")
    .split(/[、,]/)
    .map((s) => s.trim())
    .filter(Boolean),
  /**
   * 規約類が専門家の確認を受けた正式な文面か。final にするまで、各ページの上に「下書き」の帯が出る。
   */
  isDraft: process.env.NEXT_PUBLIC_LEGAL_STATUS !== "final",
} as const;

/** 規約類の差し込み項目のうち、未設定のものの名前（env:check と画面の注意に使う） */
export function missingLegalValues(): string[] {
  const out: string[] = [];
  if (!OPERATOR.name) out.push("運営者名（NEXT_PUBLIC_OPERATOR_NAME）");
  if (!OPERATOR.contactEmail) out.push("連絡先メール（NEXT_PUBLIC_CONTACT_EMAIL）");
  if (!HOSTING.supabaseRegion) out.push("Supabase のリージョン（NEXT_PUBLIC_SUPABASE_REGION）");
  if (!HOSTING.vercelRegion) out.push("Vercel のリージョン（NEXT_PUBLIC_VERCEL_REGION）");
  if (!LEGAL.effectiveDate) out.push("制定日（NEXT_PUBLIC_LEGAL_EFFECTIVE_DATE）");
  if (!LEGAL.court) out.push("管轄裁判所（NEXT_PUBLIC_LEGAL_COURT）");
  if (!LEGAL.backupRetention) out.push("バックアップの保存期間（NEXT_PUBLIC_BACKUP_RETENTION）");
  if (LEGAL.affiliatePrograms.length === 0) out.push("参加しているアフィリエイト（NEXT_PUBLIC_AFFILIATE_PROGRAMS）");
  return out;
}

/** 削除・訂正の依頼メールの mailto リンク（連絡先が未設定なら null） */
export function takedownMailto(about?: string): string | null {
  if (!OPERATOR.contactEmail) return null;
  const subject = `【SKIN FINDER】掲載情報の削除・訂正のご依頼${about ? `（${about}）` : ""}`;
  const body = [
    "対象のページのURL：",
    "ご依頼の内容（削除・訂正・その他）：",
    "理由（任意）：",
    "会社名・ブランド名（メーカー・権利者の方）：",
    "ご担当者のお名前：",
    "",
  ].join("\n");
  return `mailto:${OPERATOR.contactEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}
