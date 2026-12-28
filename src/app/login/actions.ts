"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNext } from "@/lib/auth";
import type { FormState } from "@/lib/skinlog/form";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function authErrorMessage(message: string): string {
  if (/invalid login credentials/i.test(message)) return "メールアドレスかパスワードが違います。";
  if (/email not confirmed/i.test(message)) return "メールアドレスの確認がまだです。届いたメールのリンクを開いてください。";
  if (/already registered|already been registered|user_already_exists/i.test(message)) {
    return "このメールアドレスはすでに登録されています。ログインしてください。";
  }
  if (/password/i.test(message) && /(least|short|weak)/i.test(message)) {
    return "パスワードが短すぎるか、簡単すぎます。8文字以上で、推測されにくいものにしてください。";
  }
  if (/rate limit|too many/i.test(message)) return "短い時間に何度も試したため、いったん止まっています。少し待ってからお試しください。";
  return `うまくいきませんでした。時間をおいてもう一度お試しください。（${message}）`;
}

function readCredentials(fd: FormData) {
  const email = String(fd.get("email") ?? "").trim();
  const password = String(fd.get("password") ?? "");
  return { email, password };
}

export async function signIn(_prev: FormState, fd: FormData): Promise<FormState> {
  const { email, password } = readCredentials(fd);
  if (!EMAIL.test(email) || !password) return { error: "メールアドレスとパスワードを入力してください。" };

  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) return { error: authErrorMessage(error.message) };

  const next = fd.get("next");
  redirect(safeNext(typeof next === "string" ? next : null));
}

export async function signUp(_prev: FormState, fd: FormData): Promise<FormState> {
  const { email, password } = readCredentials(fd);
  if (!EMAIL.test(email)) return { error: "メールアドレスを正しく入力してください。" };
  if (password.length < 8) return { error: "パスワードは8文字以上にしてください。" };
  if (password !== String(fd.get("password_confirm") ?? "")) return { error: "確認用のパスワードが一致しません。" };

  // 確認メールのリンクの戻り先（このサイトの /auth/confirm）
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") || host?.startsWith("127.") ? "http" : "https");
  const origin = process.env.NEXT_PUBLIC_SITE_URL?.trim() || (host ? `${proto}://${host}` : "");

  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: { emailRedirectTo: `${origin}/auth/confirm?next=/log/consent` },
  });
  if (error) return { error: authErrorMessage(error.message) };

  // メール確認が不要な設定（ローカルの既定）ならそのまま同意画面へ
  if (data.session) redirect("/log/consent");
  return {
    message: `${email} に確認メールを送りました。メールのリンクを開くと登録が完了します。ローカルの Supabase では http://127.0.0.1:54324 で届いたメールを見られます。`,
  };
}
