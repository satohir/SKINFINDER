import type { MetadataRoute } from "next";
import { listIngredientPaths, listProductPaths } from "@/lib/queries";
import { absoluteUrl } from "@/lib/site";

// 公開中の成分ページ・商品ページを検索エンジンに知らせる
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const fixed: MetadataRoute.Sitemap = [
    { url: absoluteUrl("/"), changeFrequency: "weekly", priority: 1 },
    { url: absoluteUrl("/ingredients"), changeFrequency: "weekly", priority: 0.8 },
    { url: absoluteUrl("/products"), changeFrequency: "weekly", priority: 0.6 },
  ];
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() || !process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY?.trim()) {
    console.warn("[sitemap] Supabase の接続先がないため、成分・商品ページを含めずに作ります。");
    return fixed;
  }
  const [ingredients, products] = await Promise.all([listIngredientPaths(), listProductPaths()]);
  return [
    ...fixed,
    ...ingredients.map((r) => ({
      url: absoluteUrl(r.path),
      lastModified: r.updated_at ?? undefined,
      changeFrequency: "monthly" as const,
      priority: 0.7,
    })),
    ...products.map((r) => ({
      url: absoluteUrl(r.path),
      lastModified: r.updated_at ?? undefined,
      changeFrequency: "monthly" as const,
      priority: 0.5,
    })),
  ];
}
