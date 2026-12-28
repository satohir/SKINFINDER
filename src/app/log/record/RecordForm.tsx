"use client";

import { useState } from "react";
import { ActionForm, FormMessage, SubmitButton } from "@/components/skinlog/ActionForm";
import { ScoreGroup } from "@/components/skinlog/ScoreGroup";
import { MemoHealthNote } from "@/components/skinlog/ui";
import { SKIN_ITEMS } from "@/lib/skinlog/constants";
import { saveDailyLog } from "../actions";

export interface UsableProduct {
  historyId: string;
  name: string;
}

export function RecordForm({
  date,
  defaults,
  memo,
  products,
  usedIds,
}: {
  date: string;
  defaults: Record<string, number | null>;
  memo: string;
  products: UsableProduct[];
  usedIds: string[];
}) {
  const [used, setUsed] = useState(() => new Set(usedIds));
  return (
    <ActionForm action={saveDailyLog} className="flex flex-col gap-6" aria-label="肌の記録">
      <input type="hidden" name="date" value={date} />

      <section className="rounded-lg border border-line bg-surface p-6">
        <h2 className="mb-4 text-lg font-bold">肌の状態</h2>
        <ScoreGroup
          items={SKIN_ITEMS.map((i) => ({ name: `skin_${i.key}`, label: i.label, hint: i.hint }))}
          defaults={Object.fromEntries(SKIN_ITEMS.map((i) => [`skin_${i.key}`, defaults[i.key]]))}
          low="気にならない"
          high="とても気になる"
        />
      </section>

      <section className="rounded-lg border border-line bg-surface p-6">
        <h2 className="text-lg font-bold">この日に使ったもの</h2>
        {products.length === 0 ? (
          <p className="mt-2 text-[15px] text-muted">
            この日に使っていた商品はまだ登録されていません。肌の記録だけでも保存できます。
          </p>
        ) : (
          <>
            <p className="mt-1 text-[13px] text-muted">使用中の商品から選べます。複数選んでも、選ばなくても大丈夫です。</p>
            <div className="mt-4 flex flex-wrap gap-2">
              {products.map((p) => {
                const on = used.has(p.historyId);
                return (
                  <button
                    key={p.historyId}
                    type="button"
                    aria-pressed={on}
                    onClick={() =>
                      setUsed((s) => {
                        const n = new Set(s);
                        if (on) n.delete(p.historyId);
                        else n.add(p.historyId);
                        return n;
                      })
                    }
                    className={`min-h-11 cursor-pointer rounded-md px-4 text-sm ${
                      on ? "border border-forest bg-forest-soft text-forest" : "border border-line-strong bg-surface text-ink"
                    }`}
                  >
                    {on ? "✓" : "＋"} {p.name}
                  </button>
                );
              })}
            </div>
            {[...used].map((id) => (
              <input key={id} type="hidden" name="used" value={id} />
            ))}
          </>
        )}
      </section>

      <section className="rounded-lg border border-line bg-surface p-6">
        <h2 className="text-lg font-bold">
          メモ <span className="text-sm font-normal text-muted">（任意）</span>
        </h2>
        <label htmlFor="memo" className="mt-3 block text-sm text-muted">
          気づいたこと、生活のこと（睡眠・天気など）
        </label>
        <textarea
          id="memo"
          name="memo"
          rows={3}
          maxLength={1000}
          defaultValue={memo}
          placeholder="例：暖房の部屋にいた時間が長く、夕方に頬がつっぱった"
          className="mt-2 w-full resize-y rounded-md border border-line-strong px-4 py-3"
        />
        <MemoHealthNote className="mt-2" />
      </section>

      <FormMessage />
      <div className="flex flex-wrap items-center gap-3">
        <SubmitButton>記録を保存する</SubmitButton>
        <span className="text-[13px] text-muted">この記録は非公開です。同じ日にもう一度保存すると上書きされます。</span>
      </div>
    </ActionForm>
  );
}
