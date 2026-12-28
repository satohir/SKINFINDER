import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { todayJst } from "@/lib/skinlog/dates";

// 本人の記録をすべて JSON で書き出す（RLS で本人の行だけが返る）
const TABLES = [
  "profiles",
  "user_consents",
  "user_custom_products",
  "user_product_history",
  "skin_condition_logs",
  "skin_log_usages",
  "product_experience_logs",
  "product_reviews",
  "user_photos",
  "user_tags",
  "history_tags",
  "user_favorite_products",
  "user_favorite_ingredients",
] as const;

export async function GET() {
  const supabase = await createSupabaseServerClient();
  const { data: claims } = await supabase.auth.getClaims();
  if (!claims?.claims?.sub) return NextResponse.json({ error: "ログインが必要です" }, { status: 401 });

  const out: Record<string, unknown> = { exported_at: new Date().toISOString(), note: "SKIN FINDER の肌ログ（本人の記録）" };
  for (const t of TABLES) {
    const { data, error } = await supabase.from(t).select("*");
    if (error) return NextResponse.json({ error: `${t} の読み込みに失敗しました` }, { status: 500 });
    out[t] = data;
  }
  // 使用感の点数（experience_scores は user_id を持たないので、本人の使用感の記録にひもづく分だけ）
  const { data: scores, error } = await supabase.from("experience_scores").select("*");
  if (error) return NextResponse.json({ error: "experience_scores の読み込みに失敗しました" }, { status: 500 });
  out.experience_scores = scores;

  return new NextResponse(JSON.stringify(out, null, 2), {
    headers: {
      "content-type": "application/json; charset=utf-8",
      "content-disposition": `attachment; filename="skinfinder-skinlog-${todayJst()}.json"`,
      "cache-control": "no-store",
    },
  });
}
