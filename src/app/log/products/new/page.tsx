import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { LogNav } from "@/components/skinlog/LogNav";
import { BackLink, Card, PageHeading, inputClass } from "@/components/skinlog/ui";
import { requireUser } from "@/lib/auth";
import { firstParam } from "@/lib/format";
import { searchProducts } from "@/lib/queries";
import { isUuid } from "@/lib/skinlog/form";
import { todayJst } from "@/lib/skinlog/dates";
import { HistoryForm } from "./HistoryForm";

export const metadata: Metadata = { title: "使用商品を追加" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function NewHistoryPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <LogNav current="/log/products/new" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 pt-10 pb-24 sm:px-8">
        <BackLink href="/log">マイページに戻る</BackLink>
        <PageHeading title="使用商品を追加" lead="使っている化粧品を登録すると、使い始めと今の肌・使用感を比べられます。" />
        <Suspense fallback={<Loading />}>
          <NewHistory searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function NewHistory({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireUser("/log/products/new");
  const productParam = firstParam(sp.product);
  const custom = firstParam(sp.custom) === "1";
  const q = firstParam(sp.q);

  const [{ data: categories }, { data: profile }] = await Promise.all([
    supabase.from("categories").select("id, name").order("sort_order"),
    supabase.from("profiles").select("skin_type").maybeSingle(),
  ]);
  const skinType = (profile?.skin_type as string | null | undefined) ?? null;
  const cats = (categories ?? []) as { id: number; name: string }[];

  if (custom) {
    return (
      <>
        <Link href="/log/products/new" className="text-sm">
          成分データベースから選ぶ
        </Link>
        <HistoryForm mode="custom" categories={cats} today={todayJst()} skinType={skinType} />
      </>
    );
  }

  if (isUuid(productParam)) {
    const { data: product } = await supabase
      .from("products")
      .select("id, name, slug, brand:brands(name), category:categories(name)")
      .eq("id", productParam)
      // 削除依頼などで非公開にした商品は、新しく登録できないようにする
      .eq("status", "published")
      .maybeSingle();
    if (product) {
      const p = product as unknown as { id: string; name: string; slug: string; brand: { name: string } | null; category: { name: string } | null };
      return (
        <>
          <Card>
            <p className="text-xs text-muted">{[p.category?.name, p.brand?.name].filter(Boolean).join(" ・ ")}</p>
            <p className="font-bold">{p.name}</p>
            <p className="mt-2 flex flex-wrap gap-4 text-sm">
              <Link href={`/products/${p.slug}`}>全成分を見る</Link>
              <Link href="/log/products/new">別の商品を選ぶ</Link>
            </p>
          </Card>
          <HistoryForm mode="product" productId={p.id} categories={cats} today={todayJst()} skinType={skinType} />
        </>
      );
    }
  }

  // 商品をさがす
  type Row = { id: string; name: string; brand_name: string; category_name: string };
  let rows: Row[] = [];
  if (q) {
    // 公開データ用のクライアントで探す（削除依頼で非公開にした商品は出さない）
    rows = (await searchProducts({ q })).slice(0, 30) as Row[];
  }
  return (
    <>
      <form action="/log/products/new" role="search" className="flex flex-col gap-3 rounded-lg border border-line bg-surface p-6">
        <label htmlFor="q" className="text-sm font-medium">
          商品名・ブランドでさがす
        </label>
        <div className="flex flex-wrap gap-3">
          <input id="q" name="q" type="search" defaultValue={q} placeholder="例：キュレル" className={`${inputClass} flex-1`} />
          <button type="submit" className="min-h-12 cursor-pointer rounded-md bg-forest px-6 font-bold text-white hover:bg-[#2b4535]">
            さがす
          </button>
        </div>
      </form>

      {q ? (
        rows.length === 0 ? (
          <p className="text-[15px] text-muted">「{q}」に当てはまる商品は、成分データベースにありませんでした。</p>
        ) : (
          <ul className="flex flex-col divide-y divide-line rounded-lg border border-line bg-surface">
            {rows.map((r) => (
              <li key={r.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
                <span className="flex flex-col">
                  <span className="text-xs text-muted">
                    {r.category_name} ・ {r.brand_name}
                  </span>
                  <span className="font-medium">{r.name}</span>
                </span>
                <Link href={`/log/products/new?product=${r.id}`} className="rounded-md border border-forest px-4 py-2 text-sm font-medium text-forest no-underline">
                  この商品を登録
                </Link>
              </li>
            ))}
          </ul>
        )
      ) : null}

      <Card>
        <p className="font-bold">成分データベースにない商品は</p>
        <p className="mt-1 text-[15px] text-muted">商品名などを自分で入力して登録できます。あなただけに表示されます。</p>
        <p className="mt-3">
          <Link href="/log/products/new?custom=1">自分で入力して登録する →</Link>
        </p>
      </Card>
    </>
  );
}
