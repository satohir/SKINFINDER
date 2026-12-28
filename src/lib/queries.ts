import { cacheLife } from "next/cache";
import { getSupabase } from "./supabase";
import type {
  Category,
  IngredientDetail,
  IngredientSearchRow,
  ProductDetail,
  ProductSearchRow,
  ResolvedIngredientName,
} from "./types";

// 公開データは頻繁には変わらないので数分キャッシュする（"use cache" + cacheLife）

function fail(what: string, message: string): never {
  throw new Error(`${what}の読み込みに失敗しました: ${message}`);
}

export async function getCategories(): Promise<Category[]> {
  "use cache";
  cacheLife("minutes");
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
  if (names.length === 0) return [];
  const { data, error } = await getSupabase().rpc("resolve_ingredient_names", { names });
  if (error) fail("成分名", error.message);
  return (data ?? []) as ResolvedIngredientName[];
}

export async function searchIngredients(q: string): Promise<IngredientSearchRow[]> {
  "use cache";
  cacheLife("minutes");
  const { data, error } = await getSupabase().rpc("search_ingredients", { q, max_rows: 200 });
  if (error) fail("成分", error.message);
  return (data ?? []) as IngredientSearchRow[];
}

export async function getProductDetail(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("minutes");
  const { data, error } = await getSupabase().rpc("get_product_detail", { p_slug: slug });
  if (error) fail("商品", error.message);
  return (data ?? null) as ProductDetail | null;
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export async function getIngredientDetail(id: string): Promise<IngredientDetail | null> {
  "use cache";
  cacheLife("minutes");
  if (!UUID.test(id)) return null;
  const { data, error } = await getSupabase().rpc("get_ingredient_detail", { p_id: id });
  if (error) fail("成分", error.message);
  return (data ?? null) as IngredientDetail | null;
}
