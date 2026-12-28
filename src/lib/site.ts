// サイト全体の設定（検索エンジン向けの URL・公開の可否）

/** 本番の URL（末尾の / なし）。canonical・サイトマップ・構造化データの絶対 URL に使う */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL?.trim() || "http://localhost:3000").replace(/\/+$/, "");

export const SITE_NAME = "SKIN FINDER";

/**
 * 検索エンジンに載せてよいか。SITE_INDEXING=on のときだけ robots.txt で巡回を許し、noindex を外す。
 * 公開前（データの権利確認・専門家確認が終わる前）や Vercel のプレビューで、うっかり検索に載らないようにするため。
 * ビルド時に決まるので、切り替えたら再デプロイが必要。
 */
export const INDEXING_ENABLED = process.env.SITE_INDEXING === "on";

export function absoluteUrl(path: string): string {
  return `${SITE_URL}${path.startsWith("/") ? path : `/${path}`}`;
}

/** 成分ページの URL。slug があれば /ingredients/glycerin、なければ id */
export function ingredientPath(i: { slug?: string | null; id?: string | null; ingredient_id?: string | null }): string {
  const key = i.slug || i.id || i.ingredient_id || "";
  return `/ingredients/${encodeURIComponent(key)}`;
}
