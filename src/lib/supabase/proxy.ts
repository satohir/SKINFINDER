import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { CONSENT_KINDS, CONSENT_VERSION } from "@/lib/skinlog/constants";

/** ログインしていないと開けないページ（/log 自体は説明ページなので誰でも開ける） */
function needsLogin(pathname: string) {
  return pathname.startsWith("/log/");
}

/** 同意がまだでも開けるページ */
function allowedWithoutConsent(pathname: string) {
  return pathname === "/log/consent" || pathname.startsWith("/log/settings") || pathname === "/log/export";
}

/**
 * リクエストごとにセッションを確かめ、期限が近いトークンを更新して Cookie に書き戻す。
 * あわせて、未ログインなら /login へ、同意がまだなら /log/consent へ送る。
 */
export async function updateSession(request: NextRequest) {
  let response = NextResponse.next({ request });

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim();
  // 接続先が未設定なら何もしない（各ページが原因つきのエラーを出す）
  if (!url || !key) return response;

  const supabase = createServerClient(url, key, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) request.cookies.set(name, value);
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) response.cookies.set(name, value, options);
      },
    },
  });

  // getClaims はトークンを検証する（期限切れなら更新して setAll が呼ばれる）
  const { data } = await supabase.auth.getClaims();
  const userId = data?.claims?.sub as string | undefined;
  const { pathname, search } = request.nextUrl;

  const redirectTo = (path: string) => {
    const to = request.nextUrl.clone();
    to.pathname = path;
    to.search = "";
    if (path === "/login") to.searchParams.set("next", `${pathname}${search}`);
    const res = NextResponse.redirect(to);
    // 更新したトークンを失わないように Cookie を引き継ぐ
    for (const c of response.cookies.getAll()) res.cookies.set(c);
    return res;
  };

  if (needsLogin(pathname)) {
    if (!userId) return redirectTo("/login");
    if (!allowedWithoutConsent(pathname)) {
      const { data: rows, error } = await supabase
        .from("user_consents")
        .select("consent_kind")
        .eq("version", CONSENT_VERSION);
      const agreed = new Set((rows ?? []).map((r) => r.consent_kind as string));
      if (!error && !CONSENT_KINDS.every((k) => agreed.has(k))) return redirectTo("/log/consent");
    }
  }

  return response;
}
