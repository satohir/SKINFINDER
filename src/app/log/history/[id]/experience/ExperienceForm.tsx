"use client";

import { ActionForm, FormMessage, SubmitButton } from "@/components/skinlog/ActionForm";
import { ScoreGroup } from "@/components/skinlog/ScoreGroup";
import { Field, MemoHealthNote, inputClass } from "@/components/skinlog/ui";
import { saveExperience } from "../../../actions";

export function ExperienceForm({ historyId, axes }: { historyId: string; axes: { id: number; label: string }[] }) {
  return (
    <ActionForm action={saveExperience} className="flex flex-col gap-6" aria-label="使用感の記録">
      <input type="hidden" name="history_id" value={historyId} />
      <section className="rounded-lg border border-line bg-surface p-6">
        <ScoreGroup items={axes.map((a) => ({ name: `axis_${a.id}`, label: a.label }))} low="合わなかった" high="とても良かった" />
      </section>
      <section className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6">
        <Field label="テクスチャー・香りなどのメモ" htmlFor="texture_note" optional>
          <textarea id="texture_note" name="texture_note" rows={2} maxLength={500} className={inputClass} />
        </Field>
        <Field label="感じた変化・気になった点" htmlFor="change_note" optional>
          <textarea id="change_note" name="change_note" rows={3} maxLength={1000} className={inputClass} />
        </Field>
        <MemoHealthNote />
      </section>
      <FormMessage />
      <div>
        <SubmitButton>使用感を保存する</SubmitButton>
      </div>
    </ActionForm>
  );
}
