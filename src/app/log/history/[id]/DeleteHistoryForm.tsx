"use client";

import { ActionForm, FormMessage, SubmitButton } from "@/components/skinlog/ActionForm";
import { deleteHistory } from "../../actions";

export function DeleteHistoryForm({ historyId }: { historyId: string }) {
  return (
    <details className="rounded-lg border border-line bg-surface p-6">
      <summary className="cursor-pointer text-sm text-muted">この使用履歴を削除する</summary>
      <ActionForm action={deleteHistory} className="mt-4 flex flex-col gap-4" aria-label="使用履歴の削除">
        <input type="hidden" name="history_id" value={historyId} />
        <p className="text-[15px]">
          使用開始・終了時の肌の記録、使用感、振り返りも一緒に削除されます。毎日の肌の記録は残ります（「使ったもの」からは外れます）。元に戻せません。
        </p>
        <label className="flex items-center gap-2 text-[15px]">
          <input type="checkbox" name="confirm" className="size-5 accent-terracotta-deep" />
          削除することを確認しました
        </label>
        <FormMessage />
        <div>
          <SubmitButton variant="danger" pendingLabel="削除しています…">
            削除する
          </SubmitButton>
        </div>
      </ActionForm>
    </details>
  );
}
