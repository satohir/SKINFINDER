import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";
import { GATE_COOKIE, gatePassword, hasValidGateCookie, isGateOpenPath } from "@/lib/siteGate";

/** 肌ログ・ログイン・認証の戻り先だけ、Supabase のセッションを確かめる */
function needsSession(pathname: string) {
  return pathname === "/log" || pathname.startsWith("/log/") || pathname === "/login" || pathname.startsWith("/auth/");
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;

  // 1. 合言葉（SITE_PASSWORD があるときだけ。lib/siteGate.ts）
  const password = gatePassword();
  if (password && !isGateOpenPath(pathname)) {
    const ok = await hasValidGateCookie(request.cookies.get(GATE_COOKIE)?.value, password);
    if (!ok) {
      if (request.method === "GET" || request.method === "HEAD") {
        const to = request.nextUrl.clone();
        to.pathname = "/gate";
        to.search = "";
        if (pathname !== "/") to.searchParams.set("next", `${pathname}${search}`);
        const res = NextResponse.redirect(to);
        res.headers.set("x-robots-tag", "noindex, nofollow");
        return res;
      }
      return new NextResponse("合言葉が必要です", { status: 401, headers: { "x-robots-tag": "noindex, nofollow" } });
    }
  }

  // 2. 肌ログのログイン状態
  if (needsSession(pathname)) return updateSession(request);
  return NextResponse.next();
}

export const config = {
  // 静的ファイル・画像の最適化・favicon・robots.txt 以外のすべて（合言葉をかけるため）
  matcher: ["/((?!_next/static|_next/image|favicon.ico|robots.txt).*)"],
};
