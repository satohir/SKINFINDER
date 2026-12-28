"use client";

import { ActionForm, FormMessage, SubmitButton } from "@/components/skinlog/ActionForm";
import { ScoreGroup } from "@/components/skinlog/ScoreGroup";
import { Field, MemoHealthNote, inputClass } from "@/components/skinlog/ui";
import { ENDING_REASON_LABEL, REPURCHASE_LABEL, SKIN_ITEMS } from "@/lib/skinlog/constants";
import { endHistory } from "../../../actions";

function Radios({ name, legend, options }: { name: string; legend: string; options: [string, string][] }) {
  return (
    <fieldset className="flex flex-col gap-1.5">
      <legend className="mb-1.5 text-sm font-medium">{legend}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map(([v, label]) => (
          <label
            key={v}
            className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line-strong px-4 has-checked:border-forest has-checked:bg-forest-soft"
          >
            <input type="radio" name={name} value={v} className="accent-forest" />
            {label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}

export function EndForm({ historyId, startedAt, today }: { historyId: string; startedAt: string; today: string }) {
  return (
    <ActionForm action={endHistory} className="flex flex-col gap-6" aria-label="使用の終了と振り返り">
      <input type="hidden" name="history_id" value={historyId} />

      <section className="grid gap-5 rounded-lg border border-line bg-surface p-6 md:grid-cols-2">
        <Radios
          name="status"
          legend="終わり方"
          options={[
            ["ended", "使用終了（使い切った・切り替えた など）"],
            ["stopped", "使用中止（途中でやめた）"],
          ]}
        />
        <Field label="終了日" htmlFor="ended_at">
          <input id="ended_at" name="ended_at" type="date" required min={startedAt} max={today} defaultValue={today} className={inputClass} />
        </Field>
      </section>

      <section className="flex flex-col gap-4 rounded-lg border border-line bg-surface p-6">
        <div>
          <h2 className="text-lg font-bold">いまの肌（使用開始時と同じ6項目）</h2>
          <p className="text-[13px] text-muted">わかる項目だけで大丈夫です。</p>
        </div>
        <ScoreGroup
          items={SKIN_ITEMS.map((i) => ({ name: `skin_${i.key}`, label: i.label, hint: i.hint }))}
          low="気にならない"
          high="とても気になる"
        />
      </section>

      <section className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6">
        <h2 className="text-lg font-bold">振り返り</h2>
        <ScoreGroup items={[{ name: "overall_rating", label: "総合満足度" }]} low="不満" high="とても満足" showCount={false} />
        <Radios name="repurchase_intention" legend="また買いたいか（任意）" options={Object.entries(REPURCHASE_LABEL)} />
        <Field label="終了の理由" htmlFor="ending_reason" optional>
          <select id="ending_reason" name="ending_reason" defaultValue="" className={inputClass}>
            <option value="">選ばない</option>
            {Object.entries(ENDING_REASON_LABEL).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="理由のメモ" htmlFor="ending_reason_note" optional>
          <input id="ending_reason_note" name="ending_reason_note" maxLength={200} className={inputClass} />
        </Field>
        <Field label="使ってみて感じたこと" htmlFor="change_note" optional>
          <textarea id="change_note" name="change_note" rows={3} maxLength={1000} className={inputClass} />
        </Field>
        <MemoHealthNote />
      </section>

      <FormMessage />
      <div>
        <SubmitButton>振り返りを保存する</SubmitButton>
      </div>
    </ActionForm>
  );
}
