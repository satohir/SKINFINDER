import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export interface CurrentUser {
  id: string;
  email: string | null;
}

/**
 * ログイン中のユーザー（いなければ null）。Cookie を読むので、呼ぶ側は <Suspense> の中に置く。
 * getClaims はトークンの署名と期限を確かめる（Cookie の中身をそのまま信じない）。
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;
  return { id: data.claims.sub, email: (data.claims.email as string | undefined) ?? null };
}

/** ログインが必要なページ・処理で使う。いなければログイン画面へ */
export async function requireUser(next = "/log") {
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) redirect(`/login?next=${encodeURIComponent(next)}`);
  const user: CurrentUser = { id: data.claims.sub, email: (data.claims.email as string | undefined) ?? null };
  return { supabase, user };
}

/** ログイン後に戻る先。自サイト内のパスだけを許す（外部サイトへの転送に使われないように） */
export function safeNext(next: string | null | undefined, fallback = "/log"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.startsWith("/\\")) return fallback;
  return next;
}
