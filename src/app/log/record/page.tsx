import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { LogNav } from "@/components/skinlog/LogNav";
import { BackLink, PageHeading } from "@/components/skinlog/ui";
import { requireUser } from "@/lib/auth";
import { firstParam } from "@/lib/format";
import { SKIN_ITEMS, SKIN_SCALE_NOTE } from "@/lib/skinlog/constants";
import { addDays, formatDayLong, isIsoDate, todayJst } from "@/lib/skinlog/dates";
import { getDailyLog, historiesActiveOn, historyLabel } from "@/lib/skinlog/queries";
import { RecordForm } from "./RecordForm";

export const metadata: Metadata = { title: "肌の記録" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default function RecordPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <>
      <LogNav current="/log/record" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 pt-10 pb-24 sm:px-8">
        <BackLink href="/log">マイページに戻る</BackLink>
        <Suspense fallback={<Loading />}>
          <Record searchParams={searchParams} />
        </Suspense>
      </main>
    </>
  );
}

async function Record({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  const asked = firstParam(sp.date);
  const { supabase } = await requireUser(`/log/record${isIsoDate(asked) ? `?date=${asked}` : ""}`);
  const today = todayJst();
  const date = isIsoDate(asked) && asked <= today ? asked : today;

  const [log, active] = await Promise.all([getDailyLog(supabase, date), historiesActiveOn(supabase, date)]);
  const isToday = date === today;

  return (
    <>
      <PageHeading
        title={isToday ? "今日の肌を記録する" : `${formatDayLong(date)}の肌`}
        lead={`${formatDayLong(date)} ・ ${SKIN_SCALE_NOTE}`}
      />
      <nav aria-label="日付を移動" className="flex flex-wrap gap-4 text-sm">
        <Link href={`/log/record?date=${addDays(date, -1)}`}>← 前の日</Link>
        {!isToday ? <Link href={`/log/record?date=${addDays(date, 1)}`}>次の日 →</Link> : null}
        {!isToday ? <Link href="/log/record">今日へ</Link> : null}
      </nav>
      {log ? <p className="text-sm text-muted">この日はすでに記録があります。直して保存すると上書きされます。</p> : null}
      <RecordForm
        key={date}
        date={date}
        defaults={Object.fromEntries(SKIN_ITEMS.map((i) => [i.key, log?.[i.key] ?? null]))}
        memo={log?.memo ?? ""}
        products={active.map((h) => ({ historyId: h.id, name: historyLabel(h).name }))}
        usedIds={log?.usages.map((u) => u.history_id) ?? []}
      />
    </>
  );
}
