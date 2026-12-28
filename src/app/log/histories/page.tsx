import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { LogNav } from "@/components/skinlog/LogNav";
import { BackLink, Notice, PageHeading } from "@/components/skinlog/ui";
import { requireUser } from "@/lib/auth";
import { USAGE_STATUS_LABEL } from "@/lib/skinlog/constants";
import { formatDaySlash } from "@/lib/skinlog/dates";
import { historyLabel, listHistories, type HistoryRow } from "@/lib/skinlog/queries";

export const metadata: Metadata = { title: "使用履歴" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function HistoriesPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <LogNav current="/log/histories" />
      <main className="mx-auto flex max-w-site flex-col gap-6 px-6 pt-10 pb-24 sm:px-8">
        <BackLink href="/log">マイページに戻る</BackLink>
        <PageHeading title="使用履歴" lead="同じ商品を買い直したときは、もう一度登録すると別の使用期間として残ります。" />
        <Suspense fallback={<Loading />}>
          <Histories searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Histories({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const { supabase } = await requireUser("/log/histories");
  const rows = await listHistories(supabase);
  const using = rows.filter((h) => h.status === "using");
  const done = rows.filter((h) => h.status !== "using");
  return (
    <>
      {sp.deleted ? <Notice>使用履歴を削除しました。</Notice> : null}
      <p>
        <Link href="/log/products/new">＋ 使用商品を追加</Link>
      </p>
      <Group title={`使用中（${using.length}）`} rows={using} empty="使用中の商品はありません。" />
      <Group title={`使い終わった商品（${done.length}）`} rows={done} empty="まだありません。" />
    </>
  );
}

function Group({ title, rows, empty }: { title: string; rows: HistoryRow[]; empty: string }) {
  return (
    <section className="rounded-lg border border-line bg-surface p-6">
      <h2 className="mb-3 text-lg font-bold">{title}</h2>
      {rows.length === 0 ? (
        <p className="text-[15px] text-muted">{empty}</p>
      ) : (
        <ul className="flex flex-col divide-y divide-line">
          {rows.map((h) => {
            const l = historyLabel(h);
            return (
              <li key={h.id}>
                <Link href={`/log/history/${h.id}`} className="flex flex-wrap items-baseline justify-between gap-2 py-3 text-ink no-underline">
                  <span className="flex flex-col">
                    <span className="text-xs text-muted">{[l.category, l.brand].filter(Boolean).join(" ・ ") || "自分で登録した商品"}</span>
                    <span className="font-medium">{l.name}</span>
                  </span>
                  <span className="text-sm text-muted">
                    {formatDaySlash(h.started_at)} 〜 {h.ended_at ? formatDaySlash(h.ended_at) : ""}（{USAGE_STATUS_LABEL[h.status]}）
                    {h.overall_rating ? ` ・ 満足度 ${h.overall_rating}` : ""}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
