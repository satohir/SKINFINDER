import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { ShopLinks } from "@/components/ShopLinks";
import { VerificationBadge } from "@/components/VerificationBadge";
import { PRODUCT_KIND_LABEL, SOURCE_TYPE_LABEL, formatDate, formatYen } from "@/lib/format";
import { takedownMailto } from "@/lib/operator";
import { getProductDetail } from "@/lib/queries";
import { ingredientPath } from "@/lib/site";
import type { ProductDetail } from "@/lib/types";

type Params = Promise<{ slug: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { slug } = await params;
  const p = await getProductDetail(slug);
  return { title: p ? `${p.brand.name} ${p.name}` : "商品が見つかりません" };
}

export default function ProductPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto flex max-w-site flex-col gap-6 px-6 pt-10 pb-20 sm:px-8">
      <Suspense fallback={<Loading />}>
        <ProductView params={params} />
      </Suspense>
    </main>
  );
}

async function ProductView({ params }: { params: Params }) {
  const { slug } = await params;
  const product = await getProductDetail(slug);
  if (!product) notFound();
  const v = product.version;

  return (
    <>
      <nav aria-label="パンくず" className="text-sm text-muted">
        <Link href="/">トップ</Link> ／ <Link href="/products">商品</Link> ／{" "}
        <Link href={`/products?category=${product.category.slug}`}>{product.category.name}</Link> ／ {product.brand.name}
      </nav>

      <div className="flex flex-wrap items-start gap-6">
        <div className="min-w-0 flex-[999_1_520px]">
          <p className="text-sm text-muted">
            {product.category.name} ・ {product.brand.name}
          </p>
          <h1 className="mt-1 font-serif text-[30px] font-bold leading-snug">{product.name}</h1>
          <Facts product={product} />
        </div>
        <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-2 rounded-lg bg-forest-soft px-6 py-5">
          <span className="text-[13px] font-bold text-forest">あなたの肌ログ</span>
          <span className="text-sm">この商品を使った日の肌を、MY SKIN LOG に記録できます。記録は初期設定で本人にだけ表示されます。</span>
          <Link href={`/login?mode=signup&next=${encodeURIComponent("/log")}`} className="text-sm font-medium text-forest">
            無料で記録をはじめる →
          </Link>
        </div>
      </div>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          {v ? (
            <section aria-labelledby="ingredients" className="rounded-lg border border-line bg-surface p-6">
              <h2 id="ingredients" className="text-lg font-bold">
                全成分
              </h2>
              <p className="mt-3 text-[13px] text-muted">表示どおりの原文</p>
              <p className="mt-1 rounded-md bg-paper p-4 text-sm">{v.ingredient_text}</p>

              <p className="mt-5 mb-2 text-[13px] text-muted">
                成分名をそろえた一覧（押すと成分の説明）
                <span className="inline-block border border-dashed border-line-strong px-1.5 text-xs">点線</span>
                ＝成分辞典に未登録
              </p>
              <ol className="flex flex-wrap gap-2">
                {v.ingredients.map((ing) => (
                  <li key={ing.display_order}>
                    {ing.ingredient_id ? (
                      <Link
                        href={ingredientPath({ slug: ing.ingredient_slug, id: ing.ingredient_id })}
                        title={ing.source_text !== ing.display_name ? `表示名：${ing.source_text}` : undefined}
                        className="inline-block rounded-md border border-line-strong bg-surface px-3.5 py-2 text-sm text-ink no-underline hover:border-forest hover:bg-forest-soft hover:text-forest"
                      >
                        {ing.display_name}
                      </Link>
                    ) : (
                      <span className="inline-block rounded-md border border-dashed border-line-strong px-3.5 py-2 text-sm text-muted">
                        {ing.source_text}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
              <p className="mt-4 text-[13px] text-muted">
                全成分の表示順だけでは、配合量や効果はわかりません。メーカーによっては配合目的ごとに並べて表示しています。
              </p>
            </section>
          ) : (
            <p className="rounded-lg border border-line bg-surface p-6 text-muted">この商品の全成分はまだ登録されていません。</p>
          )}

          {v ? (
            <section aria-labelledby="source" className="rounded-lg border border-line bg-surface p-6">
              <h2 id="source" className="text-lg font-bold">
                情報の出典
              </h2>
              <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(200px,1fr))] gap-3 text-sm">
                <div>
                  <dt className="text-muted">情報源</dt>
                  <dd>
                    {v.source ? (
                      <>
                        {SOURCE_TYPE_LABEL[v.source.source_type]}
                        {v.source.publisher ? `（${v.source.publisher}）` : ""}
                        {v.source.source_url ? (
                          <>
                            <br />
                            <a href={v.source.source_url} target="_blank" rel="nofollow noopener noreferrer">
                              {v.source.title ?? "ページを開く"}
                            </a>
                          </>
                        ) : null}
                      </>
                    ) : (
                      "—"
                    )}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">取得日 ／ 確認日</dt>
                  <dd>
                    {formatDate(v.source?.retrieved_at)} ／ {formatDate(v.source?.checked_at)}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted">確認状態</dt>
                  <dd>
                    <VerificationBadge status={v.verification_status} />
                  </dd>
                </div>
                {v.version_label ? (
                  <div>
                    <dt className="text-muted">版</dt>
                    <dd>{v.version_label}</dd>
                  </div>
                ) : null}
              </dl>
              <p className="mt-4 text-[13px] text-muted">
                {v.source?.source_type === "official_site"
                  ? "メーカー公式サイトに掲載された全成分の表示をもとにしています。商品パッケージの表示からの転記に、順次置き換えています。"
                  : null}
                お手元の商品のパッケージの表示と違う場合は、パッケージの表示が正しい情報です。
              </p>
              <TakedownLink productName={`${product.brand.name} ${product.name}`} />
            </section>
          ) : null}
        </div>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <ShopLinks links={product.affiliate_links} />
        </aside>
      </div>
    </>
  );
}

function TakedownLink({ productName }: { productName: string }) {
  const mailto = takedownMailto(productName);
  return (
    <p className="mt-3 text-[13px]">
      <Link href="/takedown">掲載情報の削除・訂正のご依頼</Link>
      {mailto ? (
        <>
          （<a href={mailto}>この商品についてメールする</a>）
        </>
      ) : null}
    </p>
  );
}

function Facts({ product }: { product: ProductDetail }) {
  const v = product.version;
  const capacity = v?.capacity_value != null && v.capacity_unit ? `${v.capacity_value}${v.capacity_unit === "ml" ? "mL" : "g"}` : null;
  const price = product.price;
  const perUnit =
    price && v?.capacity_value
      ? `（1${v.capacity_unit === "ml" ? "mL" : "g"}あたり 約${Math.round(price.price_yen / v.capacity_value)}円）`
      : "";
  return (
    <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
      {product.product_kind ? (
        <span>
          区分 <strong className="text-ink">{PRODUCT_KIND_LABEL[product.product_kind]}</strong>
        </span>
      ) : null}
      {capacity ? (
        <span>
          容量 <strong className="text-ink">{capacity}</strong>
        </span>
      ) : null}
      {price ? (
        <span>
          参考価格 <strong className="text-ink">{formatYen(price.price_yen)}</strong>
          {price.tax_included ? "（税込）" : "（税抜）"}
          {perUnit}
          <span className="text-xs">　販売店の情報（{formatDate(price.observed_at)}時点）</span>
        </span>
      ) : null}
      {v?.source ? (
        <span>
          取得日 <strong className="text-ink">{formatDate(v.source.retrieved_at)}</strong>
        </span>
      ) : null}
    </div>
  );
}
