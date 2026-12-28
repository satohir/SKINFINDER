import { createHash, timingSafeEqual } from "node:crypto";
import { revalidatePath, revalidateTag } from "next/cache";
import { CATALOG_TAG } from "@/lib/queries";

/**
 * 公開データのキャッシュを消す（削除依頼で商品を非公開にしたあとなど）。
 *
 *   POST /api/revalidate   Authorization: Bearer <REVALIDATE_SECRET>
 *
 * npm run takedown / npm run import:package が最後に呼ぶ。REVALIDATE_SECRET が未設定なら常に断る。
 * 非公開にした商品がすぐ見えなくなるよう、古いキャッシュは出さずに作り直す（expire: 0）。
 */
export async function POST(request: Request) {
  const secret = process.env.REVALIDATE_SECRET?.trim();
  if (!secret || secret.length < 16) {
    return Response.json({ ok: false, message: "REVALIDATE_SECRET が設定されていません" }, { status: 503 });
  }
  const given = request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!sameSecret(given, secret)) {
    return Response.json({ ok: false }, { status: 401 });
  }
  revalidateTag(CATALOG_TAG, { expire: 0 });
  revalidatePath("/", "layout");
  return Response.json({ ok: true, revalidated_at: new Date().toISOString() });
}

// 長さの違いも含めて、比べる時間から秘密の値がわからないようにする
function sameSecret(a: string, b: string): boolean {
  const ha = createHash("sha256").update(a).digest();
  const hb = createHash("sha256").update(b).digest();
  return timingSafeEqual(ha, hb);
}
