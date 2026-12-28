import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { PageTitle } from "@/components/PageTitle";
import { FEATURED_INGREDIENT_SLUGS } from "@/lib/featuredIngredients";
import { firstParam } from "@/lib/format";
import { searchIngredients } from "@/lib/queries";
import { ingredientPath } from "@/lib/site";

export const metadata: Metadata = {
  title: "化粧品の成分辞典｜成分名から配合目的・配合商品を調べる",
  description:
    "化粧水・美容液・乳液・クリームの全成分表示に出てくる成分を、表示名称・INCI名・別名から調べられる成分辞典。配合目的と一般的な性質、その成分を配合する商品がわかります。",
  // ?q= の検索結果ページは一覧ページに正規化する
  alternates: { canonical: "/ingredients" },
};

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function IngredientsPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex max-w-site flex-col gap-8 px-6 pt-10 pb-20 sm:px-8">
      <PageTitle
        eyebrow="INGREDIENTS"
        title="成分辞典"
        lead="表示名称・INCI名・別名（旧表示名称や医薬部外品の表示名称）のどれでも探せます。全角・半角の違いは気にしなくて大丈夫です。"
        motif="ingredients"
      />
      <Suspense fallback={<Loading />}>
        <IngredientSearch searchParams={searchParams} />
      </Suspense>
    </main>
  );
}

async function IngredientSearch({ searchParams }: { searchParams: SearchParams }) {
  const q = firstParam((await searchParams).q);
  const rows = await searchIngredients(q);
  const bySlug = new Map(rows.map((r) => [r.slug, r]));
  const featured = q ? [] : FEATURED_INGREDIENT_SLUGS.flatMap((s) => bySlug.get(s) ?? []);

  return (
    <>
      <form
        action="/ingredients"
        role="search"
        className="flex max-w-2xl flex-wrap gap-1.5 rounded-md border border-ink bg-surface p-1.5"
      >
        <label htmlFor="iq" className="sr-only">
          成分名
        </label>
        <input
          id="iq"
          name="q"
          type="search"
          defaultValue={q}
          placeholder="例：グリセリン、BG、Glycerin"
          className="min-w-0 flex-[1_1_240px] border-none bg-transparent px-4 py-3 outline-none"
        />
        <button type="submit" className="cursor-pointer rounded-sm bg-forest px-7 py-3 text-white hover:bg-[#2b4535]">
          検索
        </button>
      </form>

      {featured.length > 0 ? (
        <section aria-labelledby="ing-featured" className="flex flex-col gap-3">
          <h2 id="ing-featured" className="text-lg font-bold">
            まず知っておきたい成分
          </h2>
          <ul className="flex flex-wrap gap-2">
            {featured.map((i) => (
              <li key={i.id}>
                <Link
                  href={ingredientPath(i)}
                  className="inline-block rounded-md border border-line-strong bg-surface px-3.5 py-2 text-sm text-ink no-underline hover:border-forest hover:bg-forest-soft hover:text-forest"
                >
                  {i.display_name}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <section aria-labelledby="ing-result" className="flex flex-col gap-4">
        <h2 id="ing-result" className="text-lg font-bold">
          {q ? `「${q}」の検索結果 ${rows.length}件` : `成分辞典 ${rows.length}件（配合されている商品が多い順）`}
        </h2>
        {rows.length === 0 ? (
          <p className="py-6 text-muted">見つかりませんでした。別の表記（INCI名やカタカナ）でも試してください。</p>
        ) : (
          <ul className="grid gap-x-6 border-t border-ink md:grid-cols-2">
            {rows.map((i) => (
              <li key={i.id} className="border-b border-line">
                <Link
                  href={ingredientPath(i)}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-4 text-ink no-underline hover:text-forest"
                >
                  <span className="flex flex-col">
                    <span className="font-bold">{i.display_name}</span>
                    <span className="text-[13px] text-muted">
                      {[i.inci_name, i.category].filter(Boolean).join(" ・ ")}
                      {i.matched_alias ? `（別名「${i.matched_alias}」で一致）` : ""}
                    </span>
                  </span>
                  <span className="text-[13px] text-muted">{i.product_count}商品に配合</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}
