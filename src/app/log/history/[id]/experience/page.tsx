import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { LogNav } from "@/components/skinlog/LogNav";
import { BackLink, PageHeading } from "@/components/skinlog/ui";
import { requireUser } from "@/lib/auth";
import { EXPERIENCE_SCALE_NOTE } from "@/lib/skinlog/constants";
import { isUuid } from "@/lib/skinlog/form";
import { getExperienceAxes, getHistory, historyLabel } from "@/lib/skinlog/queries";
import { ExperienceForm } from "./ExperienceForm";

export const metadata: Metadata = { title: "使用感を記録する" };

type Params = Promise<{ id: string }>;

export default function ExperiencePage({ params }: { params: Params }) {
  return (
    <>
      <LogNav current="/log/histories" />
      <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 pt-10 pb-24 sm:px-8">
        <Suspense fallback={<Loading />}>
          <Experience params={params} />
        </Suspense>
      </main>
    </>
  );
}

async function Experience({ params }: { params: Params }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();
  const { supabase } = await requireUser(`/log/history/${id}/experience`);
  const [h, axes] = await Promise.all([getHistory(supabase, id), getExperienceAxes(supabase)]);
  if (!h) notFound();
  return (
    <>
      <BackLink href={`/log/history/${id}`}>使用履歴に戻る</BackLink>
      <PageHeading title="使用感を記録する" lead={`${historyLabel(h).name} ・ ${EXPERIENCE_SCALE_NOTE}`} />
      <ExperienceForm historyId={id} axes={axes} />
    </>
  );
}
