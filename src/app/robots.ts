import type { MetadataRoute } from "next";
import { INDEXING_ENABLED, absoluteUrl } from "@/lib/site";

// SITE_INDEXING=on のときだけ巡回を許す（公開前・プレビューは全部拒否）
export default function robots(): MetadataRoute.Robots {
  if (!INDEXING_ENABLED) {
    return { rules: { userAgent: "*", disallow: "/" } };
  }
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      // 本人だけの画面と、ログイン・認証まわりは検索に出さない
      disallow: ["/log", "/login", "/auth"],
    },
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
