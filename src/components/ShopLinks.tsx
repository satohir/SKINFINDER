/**
 * 購入先（アフィリエイト）リンク。リンクがあるときは必ず「PR」表記と説明文を同じ枠に出す。
 * リンクには rel="sponsored" を付ける。
 */
export function ShopLinks({ links }: { links: { network: string; shop_name: string; url: string }[] }) {
  if (links.length === 0) return null;
  return (
    <section aria-labelledby="shop-links" className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-6">
      <div className="flex items-center gap-2">
        <span className="rounded-lg border border-muted px-2 py-0.5 text-xs font-bold text-muted">PR</span>
        <h2 id="shop-links" className="text-base font-bold">
          購入先
        </h2>
      </div>
      {links.map((l) => (
        <a
          key={`${l.network}-${l.shop_name}`}
          href={l.url}
          target="_blank"
          rel="sponsored nofollow noopener noreferrer"
          className="flex justify-between gap-2 rounded-md border border-line-strong px-4 py-3 text-ink no-underline hover:border-forest hover:text-ink"
        >
          <span>{l.shop_name} で見る</span>
          <span aria-hidden="true">↗</span>
        </a>
      ))}
      <p className="text-xs text-muted">
        このリンクはアフィリエイト広告です。ここから購入されると当サイトに報酬が入ることがありますが、検索結果の並び順や成分情報には影響しません。
      </p>
    </section>
  );
}
