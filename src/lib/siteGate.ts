// サイト全体の合言葉（家族・知人だけに見せる限定公開用）
//
// SITE_PASSWORD に値が入っているときだけ、全ページを合言葉の入力画面（/gate）の後ろに置く。
// 空なら何もしない（手元の開発はそのまま）。合言葉を変えると、それまでに入った人も入り直しになる。
// Cookie には合言葉そのものではなく、合言葉から作った署名（HMAC-SHA256）を入れる。

export const GATE_COOKIE = "sf_gate";
/** 一度入れば、この日数は聞かれない */
export const GATE_MAX_AGE_DAYS = 30;

/** 合言葉の画面・受付と、削除依頼スクリプトのキャッシュ消去（自前の合言葉で守られている）は素通り */
export const GATE_OPEN_PATHS = ["/gate", "/api/gate", "/api/revalidate"];

export function gatePassword(): string | null {
  const v = process.env.SITE_PASSWORD?.trim();
  return v ? v : null;
}

async function hmacHex(key: string, message: string): Promise<string> {
  const enc = new TextEncoder();
  const k = await crypto.subtle.importKey("raw", enc.encode(key), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = await crypto.subtle.sign("HMAC", k, enc.encode(message));
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, "0")).join("");
}

/** 合言葉から Cookie に入れる値を作る */
export function gateToken(password: string): Promise<string> {
  return hmacHex(password, "skinfinder-site-gate:v1");
}

/** 長さの違いも含め、比べる時間から中身がわからないように比べる */
export async function sameText(a: string, b: string): Promise<boolean> {
  const key = "skinfinder-compare";
  const [ha, hb] = await Promise.all([hmacHex(key, a), hmacHex(key, b)]);
  let diff = 0;
  for (let i = 0; i < ha.length; i++) diff |= ha.charCodeAt(i) ^ hb.charCodeAt(i);
  return diff === 0;
}

export async function hasValidGateCookie(cookieValue: string | undefined, password: string): Promise<boolean> {
  if (!cookieValue) return false;
  return sameText(cookieValue, await gateToken(password));
}

export function isGateOpenPath(pathname: string): boolean {
  return GATE_OPEN_PATHS.some((p) => pathname === p || pathname.startsWith(`${p}/`));
}
