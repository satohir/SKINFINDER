import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { PageTitle } from "@/components/PageTitle";
import { VerificationBadge } from "@/components/VerificationBadge";
import { firstParam, splitNames } from "@/lib/format";
import { getCategories, resolveIngredientNames, searchProducts } from "@/lib/queries";

export const metadata: Metadata = { title: "商品をさがす" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function ProductsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex max-w-site flex-col gap-8 px-6 pt-10 pb-20 sm:px-8">
      <PageTitle
        eyebrow="PRODUCTS"
        title="商品をさがす"
        lead="商品名・ブランドのほか、「この成分を含む」「この成分を含まない」でも絞り込めます。"
        motif="products"
      />
      <Suspense fallback={<Loading />}>
        <ProductSearch searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function ProductSearch({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const q = firstParam(sp.q);
  const category = firstParam(sp.category);
  const withText = firstParam(sp.with);
  const withoutText = firstParam(sp.without);

  const [categories, withResolved, withoutResolved] = await Promise.all([
    getCategories(),
    resolveIngredientNames(splitNames(withText)),
    resolveIngredientNames(splitNames(withoutText)),
  ]);

  const unknownNames = [...withResolved, ...withoutResolved].filter((r) => !r.ingredient_id).map((r) => r.input);
  const includeIds = withResolved.flatMap((r) => (r.ingredient_id ? [r.ingredient_id] : []));
  const excludeIds = withoutResolved.flatMap((r) => (r.ingredient_id ? [r.ingredient_id] : []));
  // 「含む」に辞典にない名前があるときは、該当なしとして扱う（条件を黙って外さない）
  const hasUnknownInclude = withResolved.some((r) => !r.ingredient_id);

  const rows = hasUnknownInclude
    ? []
    : await searchProducts({ q, category: category || undefined, includeIds, excludeIds });
  const usesExclude = excludeIds.length > 0;

  return (
    <>
      <form action="/products" role="search" className="grid gap-4 rounded-lg border border-line bg-surface p-6 md:grid-cols-2">
        <Field label="商品名・ブランド" htmlFor="q">
          <input id="q" name="q" type="search" defaultValue={q} placeholder="例：キュレル" className={inputClass} />
        </Field>
        <Field label="カテゴリ" htmlFor="category">
          <select id="category" name="category" defaultValue={category} className={inputClass}>
            <option value="">すべて</option>
            {categories.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="含む成分（すべて含む）" htmlFor="with" hint="複数は「、」で区切る">
          <input id="with" name="with" defaultValue={withText} placeholder="例：セラミドNP、グリセリン" className={inputClass} />
        </Field>
        <Field label="含まない成分（どれも含まない）" htmlFor="without" hint="複数は「、」で区切る">
          <input id="without" name="without" defaultValue={withoutText} placeholder="例：エタノール" className={inputClass} />
        </Field>
        <div className="flex flex-wrap items-center gap-4 md:col-span-2">
          <button type="submit" className="cursor-pointer rounded-md bg-forest px-8 py-3 font-bold text-white hover:bg-[#2b4535]">
            検索
          </button>
          <Link href="/products" className="text-sm">
            条件をクリア
          </Link>
        </div>
      </form>

      {unknownNames.length > 0 ? (
        <p role="note" className="rounded-md border border-terracotta-deep bg-surface px-4 py-3 text-sm">
          「{unknownNames.join("」「")}」は成分辞典にまだ登録がないため、条件に使えませんでした。
          <Link href={`/ingredients?q=${encodeURIComponent(unknownNames[0])}`} className="ml-1">
            成分を探す
          </Link>
        </p>
      ) : null}

      <section aria-labelledby="result-heading" className="flex flex-col gap-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="result-heading" className="text-lg font-bold">
            {rows.length}件
          </h2>
          <p className="text-xs text-muted">並び順：カテゴリ・ブランド名順（広告の有無では変わりません）</p>
        </div>
        {usesExclude ? (
          <p className="text-sm text-muted">
            「含まない」の判定は、成分辞典と照合できた成分だけで行っています。未照合の成分がある商品には件数を表示しています。
          </p>
        ) : null}
        {rows.length === 0 ? (
          <p className="py-6 text-muted">条件に合う商品が見つかりませんでした。</p>
        ) : (
          <ul className="grid gap-3 md:grid-cols-2">
            {rows.map((p) => (
              <li key={p.id}>
                <Link
                  href={`/products/${p.slug}`}
                  className="flex h-full flex-col gap-1 rounded-lg border border-line bg-surface p-5 text-ink no-underline hover:border-forest hover:text-ink"
                >
                  <span className="text-[13px] text-muted">
                    {p.category_name} ・ {p.brand_name}
                  </span>
                  <span className="font-serif text-lg font-bold leading-snug">{p.name}</span>
                  <span className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-1 text-[13px] text-muted">
                    <span>全成分 {p.ingredient_count}</span>
                    {usesExclude && p.unmatched_count > 0 ? <span>未照合 {p.unmatched_count}</span> : null}
                    <VerificationBadge status={p.verification_status} />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

const inputClass =
  "w-full rounded-md border border-line-strong bg-surface px-4 py-2.5 text-ink outline-none focus:border-forest";

function Field({
  label,
  htmlFor,
  hint,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {hint ? <span className="ml-2 text-xs font-normal text-muted">{hint}</span> : null}
      </label>
      {children}
    </div>
  );
}
