import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { VerificationBadge } from "@/components/VerificationBadge";
import { SOURCE_TYPE_LABEL, formatDate } from "@/lib/format";
import { getIngredientDetail } from "@/lib/queries";

type Params = Promise<{ id: string }>;

const ALIAS_KIND_LABEL: Record<string, string> = {
  former_name: "旧表示名称",
  inci_variant: "INCI名の表記違い",
  common: "通称",
  variant: "表記ゆれ",
  quasi_drug_name: "医薬部外品の表示名称",
};

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { id } = await params;
  const i = await getIngredientDetail(id);
  return { title: i ? `${i.display_name}（成分）` : "成分が見つかりません" };
}

export default function IngredientPage({ params }: { params: Params }) {
  return (
    <main className="mx-auto flex max-w-site flex-col gap-6 px-6 pt-10 pb-20 sm:px-8">
      <Suspense fallback={<Loading />}>
        <IngredientView params={params} />
      </Suspense>
    </main>
  );
}

async function IngredientView({ params }: { params: Params }) {
  const { id } = await params;
  const ing = await getIngredientDetail(id);
  if (!ing) notFound();
  const name = encodeURIComponent(ing.display_name);

  return (
    <>
      <nav aria-label="パンくず" className="text-sm text-muted">
        <Link href="/">トップ</Link> ／ <Link href="/ingredients">成分</Link> ／ {ing.display_name}
      </nav>

      <div className="flex flex-wrap items-start gap-6">
        <div className="flex min-w-0 flex-[999_1_560px] flex-col gap-6">
          <div>
            <p className="text-sm text-muted">{ing.category ?? "分類 未登録"}</p>
            <h1 className="mt-1 font-serif text-[30px] font-bold leading-snug">{ing.display_name}</h1>
            <p className="mt-1 text-sm text-muted">INCI名：{ing.inci_name ?? "—"}</p>
          </div>

          <section aria-labelledby="about" className="rounded-lg border border-line bg-surface p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="about" className="text-lg font-bold">
                どんな成分か
              </h2>
              <VerificationBadge status={ing.verification_status} />
            </div>
            <dl className="mt-3 flex flex-col gap-3 text-[15px]">
              {ing.function_description ? (
                <div>
                  <dt className="text-[13px] text-muted">主な配合目的</dt>
                  <dd>{ing.function_description}</dd>
                </div>
              ) : null}
              {ing.description ? (
                <div>
                  <dt className="text-[13px] text-muted">説明</dt>
                  <dd>{ing.description}</dd>
                </div>
              ) : null}
              {ing.detail_description ? (
                <div>
                  <dt className="text-[13px] text-muted">くわしく</dt>
                  <dd>{ing.detail_description}</dd>
                </div>
              ) : null}
            </dl>
            <p className="mt-4 text-[13px] text-muted">
              配合の目的や一般的な性質の説明で、効果・効能を保証するものではありません。肌に合うかどうかは人によって違います。
            </p>
          </section>

          {ing.aliases.length > 0 ? (
            <section aria-labelledby="aliases" className="rounded-lg border border-line bg-surface p-6">
              <h2 id="aliases" className="text-lg font-bold">
                別名・ほかの表記
              </h2>
              <ul className="mt-3 flex flex-wrap gap-2 text-sm">
                {ing.aliases.map((a) => (
                  <li key={a.alias_name} className="rounded-md border border-line-strong px-3 py-1.5">
                    {a.alias_name}
                    <span className="ml-2 text-xs text-muted">{ALIAS_KIND_LABEL[a.alias_kind] ?? a.alias_kind}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="in-products" className="rounded-lg border border-line bg-surface p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <h2 id="in-products" className="text-lg font-bold">
                この成分を含む商品 {ing.products.length}件
              </h2>
              <p className="flex gap-4 text-sm">
                <Link href={`/products?with=${name}`}>含む商品で絞り込む</Link>
                <Link href={`/products?without=${name}`}>含まない商品を探す</Link>
              </p>
            </div>
            {ing.products.length === 0 ? (
              <p className="mt-3 text-muted">登録されている商品にはありません。</p>
            ) : (
              <ul className="mt-3 grid gap-x-6 md:grid-cols-2">
                {ing.products.map((p) => (
                  <li key={p.slug} className="border-b border-line">
                    <Link href={`/products/${p.slug}`} className="flex flex-col py-3 text-ink no-underline hover:text-forest">
                      <span className="text-[13px] text-muted">
                        {p.category_name} ・ {p.brand_name}
                      </span>
                      <span>{p.name}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="flex min-w-0 flex-[1_1_300px] flex-col gap-4">
          <section aria-labelledby="ing-source" className="rounded-lg border border-line bg-surface p-6 text-sm">
            <h2 id="ing-source" className="text-base font-bold">
              説明の出典
            </h2>
            {ing.sources.length === 0 ? (
              <p className="mt-2 text-muted">未登録</p>
            ) : (
              <ul className="mt-2 flex flex-col gap-3">
                {ing.sources.map((s, k) => (
                  <li key={k}>
                    <span className="text-muted">{SOURCE_TYPE_LABEL[s.source_type]}</span>
                    <br />
                    {s.source_url ? (
                      <a href={s.source_url} target="_blank" rel="nofollow noopener noreferrer">
                        {s.title ?? s.source_url}
                      </a>
                    ) : (
                      (s.title ?? "—")
                    )}
                    <br />
                    <span className="text-muted">取得日 {formatDate(s.retrieved_at)}</span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-muted">確認日 {formatDate(ing.checked_at)}</p>
          </section>
        </aside>
      </div>
    </>
  );
}
