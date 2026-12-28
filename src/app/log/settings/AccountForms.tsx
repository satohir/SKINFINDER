"use client";

import { ActionForm, FormMessage, SubmitButton } from "@/components/skinlog/ActionForm";
import { Field, inputClass } from "@/components/skinlog/ui";
import { deleteAccount } from "../actions";

export function DeleteAccountForm() {
  return (
    <ActionForm action={deleteAccount} className="flex flex-col gap-4" aria-label="アカウントの削除">
      <p className="text-[15px]">
        アカウントを削除すると、肌の記録・使用履歴・使用感・メモ・同意の記録など、あなたのデータはすべて削除されます。元に戻せません。必要なら先に書き出してください。
      </p>
      <Field label="確認のため「削除する」と入力してください" htmlFor="confirm_text">
        <input id="confirm_text" name="confirm_text" autoComplete="off" className={inputClass} />
      </Field>
      <FormMessage />
      <div>
        <SubmitButton variant="danger" pendingLabel="削除しています…">
          アカウントとすべての記録を削除する
        </SubmitButton>
      </div>
    </ActionForm>
  );
}
