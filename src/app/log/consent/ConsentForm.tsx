"use client";

import { ActionForm, FormMessage, SubmitButton } from "@/components/skinlog/ActionForm";
import { giveConsent } from "../actions";

const ITEMS = [
  {
    kind: "terms_privacy",
    label: "上に書いた「肌ログの記録の扱い」と、利用規約・プライバシーポリシーに同意します。",
  },
  {
    kind: "sensitive_info",
    label:
      "メモには病名や通院・処方された薬のことを書かないようにします。もし書いた場合は、本人だけが見られる記録として保存されることに同意します。",
  },
  {
    kind: "age_16_plus",
    label: "16歳以上です。",
  },
] as const;

export function ConsentForm({ next }: { next: string }) {
  return (
    <ActionForm action={giveConsent} className="flex flex-col gap-5" aria-label="同意">
      <input type="hidden" name="next" value={next} />
      <fieldset className="flex flex-col gap-4">
        <legend className="mb-2 font-bold">同意の確認（すべて必要です）</legend>
        {ITEMS.map((item) => (
          <label key={item.kind} className="flex cursor-pointer items-start gap-3 text-[15px]">
            <input type="checkbox" name={`agree_${item.kind}`} className="mt-1 size-5 shrink-0 accent-forest" />
            <span>{item.label}</span>
          </label>
        ))}
      </fieldset>
      <FormMessage />
      <div>
        <SubmitButton pendingLabel="保存しています…">同意して肌ログをはじめる</SubmitButton>
      </div>
    </ActionForm>
  );
}
