import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { LogNav } from "@/components/skinlog/LogNav";
import { BackLink, PageHeading } from "@/components/skinlog/ui";
import { requireUser } from "@/lib/auth";
import { formatDaySlash, todayJst } from "@/lib/skinlog/dates";
import { isUuid } from "@/lib/skinlog/form";
import { getHistory, historyLabel } from "@/lib/skinlog/queries";
import { EndForm } from "./EndForm";

export const metadata: Metadata = { title: "使用を終了して振り返る" };

type Params = Promise<{ id: string }>;

export default function EndPage({ params }: { params: Params }) {
  return (
    <>
      <LogNav current="/log/histories" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 pt-10 pb-24 sm:px-8">
        <Suspense fallback={<Loading />}>
          <End params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function End({ params }: { params: Params }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser(`/log/history/${id}/end`);
  const h = await getHistory(supabase, id);
  if (!h) notFound();
  if (h.status !== "using") redirect(`/log/history/${id}`);
  return (
    <>
      <BackLink href={`/log/history/${id}`}>使用履歴に戻る</BackLink>
      <PageHeading
        title="使用を終了して振り返る"
        lead={`${historyLabel(h).name} ・ ${formatDaySlash(h.started_at)}から使用`}
      />
      <EndForm historyId={id} startedAt={h.started_at} today={todayJst()} />
    </>
  );
}
