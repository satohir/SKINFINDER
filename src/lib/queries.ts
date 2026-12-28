import { cacheLife, cacheTag } from "next/cache";
import { getSupabase } from "./supabase";
import type {
  Category,
  IngredientDetail,
  IngredientPageData,
  IngredientSearchRow,
  ProductDetail,
  ProductSearchRow,
  ResolvedIngredientName,
  SitemapRow,
} from "./types";

/** 公開データのキャッシュにつける目印（/api/revalidate で消す） */
export const CATALOG_TAG = "catalog";

// 公開データは頻繁には変わらないので数分キャッシュする（"use cache" + cacheLife）。
// すべて CATALOG_TAG を付け、削除依頼で非公開にしたときは /api/revalidate でまとめて消す

function fail(what: string, message: string): never {
  throw new Error(`${what}の読み込みに失敗しました: ${message}`);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const { data, error } = await getSupabase().from("categories").select("slug,name").order("sort_order");
  if (error) fail("カテゴリ", error.message);
  return (data ?? []) as Category[];
}

export async function searchProducts(params: {
  q?: string;
  category?: string;
  includeIds?: string[];
  excludeIds?: string[];
}): Promise<ProductSearchRow[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const args: Record<string, unknown> = {};
  if (params.q) args.q = params.q;
  if (params.category) args.category_slug = params.category;
  if (params.includeIds?.length) args.include_ids = params.includeIds;
  if (params.excludeIds?.length) args.exclude_ids = params.excludeIds;
  const { data, error } = await getSupabase().rpc("search_products", args);
  if (error) fail("商品", error.message);
  return (data ?? []) as ProductSearchRow[];
}

export async function resolveIngredientNames(names: string[]): Promise<ResolvedIngredientName[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  if (names.length === 0) return [];
  const { data, error } = await getSupabase().rpc("resolve_ingredient_names", { names });
  if (error) fail("成分名", error.message);
  return (data ?? []) as ResolvedIngredientName[];
}

export async function searchIngredients(q: string): Promise<IngredientSearchRow[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  // 検索語なし＝辞典の一覧。成分ページへの内部リンクを切らさないよう全件出す
  const { data, error } = await getSupabase().rpc("search_ingredients", { q, max_rows: q ? 200 : 1000 });
  if (error) fail("成分", error.message);
  return (data ?? []) as IngredientSearchRow[];
}

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  const { data, error } = await getSupabase().rpc("get_product_detail", { p_slug: slug });
  if (error) fail("商品", error.message);
  return (data ?? null) as ProductDetail | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getIngredientDetail(id: string): Promise<IngredientDetail | null> {
  "use cache";
  cacheLife("minutes");
  cacheTag(CATALOG_TAG);
  if (!UUID.test(id)) return null;
  const { data, error } = await getSupabase().rpc("get_ingredient_detail", { p_id: id });
  if (error) fail("成分", error.message);
  return (data ?? null) as IngredientDetail | null;
}

/** 成分ページ1枚ぶん。key は slug か id（id のときは画面側で slug の URL に転送する） */
export async function getIngredientPage(key: string): Promise<IngredientPageData | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  if (!key || key.length > 200) return null;
  const { data, error } = await getSupabase().rpc("get_ingredient_page", { p_key: key });
  if (error) fail("成分", error.message);
  return (data ?? null) as IngredientPageData | null;
}

/** 公開中の成分ページの一覧（サイトマップ・事前生成用） */
export async function listIngredientPaths(): Promise<(SitemapRow & { key: string })[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const { data, error } = await getSupabase()
    .from("ingredients")
    .select("id,slug,updated_at")
    .order("display_name")
    .limit(5000);
  if (error) fail("成分の一覧", error.message);
  return (data ?? []).map((r: { id: string; slug: string | null; updated_at: string | null }) => {
    const key = r.slug || r.id;
    return { key, path: `/ingredients/${encodeURIComponent(key)}`, updated_at: r.updated_at };
  });
}

/** 公開中の商品ページの一覧（サイトマップ用） */
export async function listProductPaths(): Promise<SitemapRow[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CATALOG_TAG);
  const { data, error } = await getSupabase().from("products").select("slug,updated_at").order("slug").limit(5000);
  if (error) fail("商品の一覧", error.message);
  return (data ?? []).map((r: { slug: string; updated_at: string | null }) => ({
    path: `/products/${encodeURIComponent(r.slug)}`,
    updated_at: r.updated_at,
  }));
}
