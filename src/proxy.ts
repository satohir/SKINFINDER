import type { NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  return updateSession(request);
}

export const config = {
  // 肌ログ・ログイン・認証の戻り先だけで動かす（公開DBのページは素通り）
  matcher: ["/log/:path*", "/login", "/auth/:path*"],
};
