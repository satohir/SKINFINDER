// 読み取り用関数（supabase/migrations/*_public_read_functions.sql）が返す形
export type VerificationStatus = "unverified" | "needs_review" | "verified" | "rejected";
export type SourceType =
  | "official_site"
  | "package"
  | "maker_permission"
  | "retailer"
  | "government"
  | "literature"
  | "other";

/** 化粧品か医薬部外品か（パッケージの表示どおり。不明なら null） */
export type ProductKind = "cosmetic" | "quasi_drug";

export interface Category {
  slug: string;
  name: string;
}

export interface ProductSearchRow {
  id: string;
  slug: string;
  name: string;
  brand_name: string;
  category_slug: string;
  category_name: string;
  ingredient_count: number;
  unmatched_count: number;
  verification_status: VerificationStatus | null;
}

export interface IngredientSearchRow {
  id: string;
  slug: string | null;
  display_name: string;
  inci_name: string | null;
  category: string | null;
  matched_alias: string | null;
  product_count: number;
  verification_status: VerificationStatus;
}

export interface ResolvedIngredientName {
  input: string;
  ingredient_id: string | null;
  display_name: string | null;
}

export interface SourceInfo {
  source_type: SourceType;
  title: string | null;
  publisher?: string | null;
  source_url: string | null;
  retrieved_at: string;
  checked_at?: string | null;
}

export interface VersionIngredient {
  display_order: number;
  source_text: string;
  verification_status: VerificationStatus;
  ingredient_id: string | null;
  ingredient_slug?: string | null;
  display_name: string | null;
  category: string | null;
}

export interface ProductDetail {
  id: string;
  slug: string;
  name: string;
  product_kind: ProductKind | null;
  brand: { name: string; official_url: string | null };
  category: Category;
  version: {
    id: string;
    version_label: string | null;
    ingredient_text: string;
    capacity_value: number | null;
    capacity_unit: "ml" | "g" | null;
    verification_status: VerificationStatus;
    source: SourceInfo | null;
    ingredients: VersionIngredient[];
  } | null;
  price: { price_yen: number; price_kind: string; tax_included: boolean; observed_at: string } | null;
  affiliate_links: { network: string; shop_name: string; url: string }[];
  needs_pr_label: boolean;
}

export interface IngredientDetail {
  id: string;
  display_name: string;
  inci_name: string | null;
  category: string | null;
  function_description: string | null;
  description: string | null;
  detail_description: string | null;
  verification_status: VerificationStatus;
  checked_at: string | null;
  aliases: { alias_name: string; alias_kind: string }[];
  sources: (SourceInfo & { field: string })[];
  products: { slug: string; name: string; brand_name: string; category_name: string }[];
}

/** 成分ページ1枚ぶん（get_ingredient_page） */
export interface IngredientLink {
  id: string;
  slug: string | null;
  display_name: string;
}

export interface IngredientPageData {
  id: string;
  slug: string | null;
  display_name: string;
  inci_name: string | null;
  category: string | null;
  function_description: string | null;
  description: string | null;
  detail_description: string | null;
  verification_status: VerificationStatus;
  checked_at: string | null;
  updated_at: string;
  aliases: { alias_name: string; alias_kind: string }[];
  sources: (SourceInfo & { field: string })[];
  products: {
    slug: string;
    name: string;
    brand_name: string;
    category_name: string;
    display_order: number;
    ingredient_total: number;
  }[];
  /** 全成分表示の前・中ほど・後ろのどこに書かれているか（商品数） */
  position: { front: number; middle: number; back: number } | null;
  same_category: (IngredientLink & { product_count: number })[];
  co_occurring: (IngredientLink & { shared: number })[];
}

export interface SitemapRow {
  path: string;
  updated_at: string | null;
}
