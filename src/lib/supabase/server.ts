import { createServerClient } from "@supabase/ssr";
import { io } from "next/cache";
import { cookies } from "next/headers";
import { supabaseEnv } from "./env";

/**
 * ログイン中の本人として Supabase を使うクライアント（リクエストごとに作る）。
 * セッションは Cookie に入っていて、RLS により本人の行だけが読み書きできる。
 * Server Component からは Cookie を書けないので、トークンの更新は src/proxy.ts が受け持つ。
 */
export async function createSupabaseServerClient() {
  // 以降はリクエストのたびに動かす（Supabase の認証処理が現在時刻を読むため。io() がないと
  // 先読み（prerender）の途中で時刻を読んだとしてエラーになる）
  await io();
  const { url, key } = supabaseEnv();
  const cookieStore = await cookies();
  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Server Component から呼ばれたときは書けない（proxy が更新するので無視してよい）
        }
      },
    },
  });
}
