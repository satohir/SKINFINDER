import { NextResponse, type NextRequest } from "next/server";
import { safeNext } from "@/lib/auth";
import { GATE_COOKIE, GATE_MAX_AGE_DAYS, gatePassword, gateToken, sameText } from "@/lib/siteGate";

/**
 * 合言葉の受付（/gate のフォームの送り先）。
 * 合っていれば Cookie を付けて元のページへ、違えば少し待ってから /gate に戻す（総当たりを遅くする）。
 */
export async function POST(request: NextRequest) {
  // request.url ではなく nextUrl（実際に開かれたホスト名）から転送先を作る
  const at = (path: string) => {
    const u = request.nextUrl.clone();
    const [p, q] = path.split("?");
    u.pathname = p;
    u.search = q ? `?${q}` : "";
    return u;
  };
  const fd = await request.formData();
  const given = String(fd.get("password") ?? "").trim();
  const nextRaw = fd.get("next");
  const next = safeNext(typeof nextRaw === "string" ? nextRaw : null, "/");
  const password = gatePassword();

  if (!password) return NextResponse.redirect(at(next), 303);

  if (!given || !(await sameText(given, password))) {
    await new Promise((r) => setTimeout(r, 800));
    const back = at("/gate");
    back.searchParams.set("error", "1");
    if (next !== "/") back.searchParams.set("next", next);
    return NextResponse.redirect(back, 303);
  }

  const res = NextResponse.redirect(at(next), 303);
  res.cookies.set(GATE_COOKIE, await gateToken(password), {
    httpOnly: true,
    secure: request.nextUrl.protocol === "https:",
    sameSite: "lax",
    path: "/",
    maxAge: GATE_MAX_AGE_DAYS * 24 * 60 * 60,
  });
  return res;
}
