"use client";

import { ActionForm, FormMessage, SubmitButton } from "@/components/skinlog/ActionForm";
import { ScoreGroup } from "@/components/skinlog/ScoreGroup";
import { Field, MemoHealthNote, inputClass } from "@/components/skinlog/ui";
import { SKIN_ITEMS, SKIN_TYPE_LABEL, USAGE_FREQUENCY_LABEL, USAGE_TIMING_LABEL } from "@/lib/skinlog/constants";
import { createHistory } from "../../actions";

export function HistoryForm({
  mode,
  productId,
  categories,
  today,
  skinType,
}: {
  mode: "product" | "custom";
  productId?: string;
  categories: { id: number; name: string }[];
  today: string;
  skinType: string | null;
}) {
  return (
    <ActionForm action={createHistory} className="flex flex-col gap-6" aria-label="使用商品の登録">
      <input type="hidden" name="mode" value={mode} />
      {productId ? <input type="hidden" name="product_id" value={productId} /> : null}

      {mode === "custom" ? (
        <section className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6">
          <h2 className="text-lg font-bold">商品</h2>
          <p className="-mt-3 text-[13px] text-muted">
            成分データベースにない商品は、あなただけの商品として登録できます（ほかの人には見えません）。
          </p>
          <Field label="商品名" htmlFor="custom_product_name">
            <input id="custom_product_name" name="custom_product_name" required maxLength={120} className={inputClass} />
          </Field>
          <Field label="ブランド" htmlFor="custom_brand_name" optional>
            <input id="custom_brand_name" name="custom_brand_name" maxLength={80} className={inputClass} />
          </Field>
          <Field label="カテゴリ" htmlFor="custom_category_id" optional>
            <select id="custom_category_id" name="custom_category_id" defaultValue="" className={inputClass}>
              <option value="">選ばない</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </Field>
          <Field label="全成分" htmlFor="custom_ingredient_text" optional hint="パッケージの表示を写しておくと、あとで見返せます。">
            <textarea id="custom_ingredient_text" name="custom_ingredient_text" rows={3} maxLength={5000} className={inputClass} />
          </Field>
        </section>
      ) : null}

      <section className="grid gap-5 rounded-lg border border-line bg-surface p-6 md:grid-cols-2">
        <h2 className="text-lg font-bold md:col-span-2">使い方</h2>
        <Field label="使用開始日" htmlFor="started_at">
          <input id="started_at" name="started_at" type="date" required max={today} defaultValue={today} className={inputClass} />
        </Field>
        <Field label="購入日" htmlFor="purchased_at" optional>
          <input id="purchased_at" name="purchased_at" type="date" max={today} className={inputClass} />
        </Field>
        <fieldset className="flex flex-col gap-1.5 md:col-span-2">
          <legend className="mb-1.5 text-sm font-medium">
            使うタイミング <span className="font-normal text-muted">（任意）</span>
          </legend>
          <div className="flex flex-wrap gap-2">
            {Object.entries(USAGE_TIMING_LABEL).map(([v, label]) => (
              <label key={v} className="flex min-h-11 cursor-pointer items-center gap-2 rounded-md border border-line-strong px-4 has-checked:border-forest has-checked:bg-forest-soft">
                <input type="radio" name="usage_timing" value={v} className="accent-forest" />
                {label}
              </label>
            ))}
          </div>
        </fieldset>
        <Field label="使用頻度" htmlFor="usage_frequency" optional>
          <select id="usage_frequency" name="usage_frequency" defaultValue="" className={inputClass}>
            <option value="">選ばない</option>
            {Object.entries(USAGE_FREQUENCY_LABEL).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </Field>
        <Field label="使用量" htmlFor="usage_amount" optional hint="例：2プッシュ、パール粒大">
          <input id="usage_amount" name="usage_amount" maxLength={80} className={inputClass} />
        </Field>
        <div className="md:col-span-2">
          <Field label="使い方のメモ" htmlFor="usage_method" optional hint="例：手のひらで温めてからなじませる">
            <textarea id="usage_method" name="usage_method" rows={2} maxLength={500} className={inputClass} />
          </Field>
        </div>
        <div className="md:col-span-2">
          <Field label="使い始めたときのメモ" htmlFor="memo" optional hint="例：季節の変わり目で頬の乾燥が気になっている">
            <textarea id="memo" name="memo" rows={2} maxLength={1000} className={inputClass} />
          </Field>
          <MemoHealthNote className="mt-2" />
        </div>
      </section>

      <section className="flex flex-col gap-5 rounded-lg border border-line bg-surface p-6">
        <div>
          <h2 className="text-lg font-bold">使い始めたときの肌</h2>
          <p className="text-[13px] text-muted">あとで、使っている間や使い終わったときの肌と比べるために使います。わかる項目だけで大丈夫です。</p>
        </div>
        <ScoreGroup
          items={SKIN_ITEMS.map((i) => ({ name: `skin_${i.key}`, label: i.label, hint: i.hint }))}
          low="気にならない"
          high="とても気になる"
        />
        <Field label="肌質（自己申告）" htmlFor="skin_type" optional>
          <select id="skin_type" name="skin_type" defaultValue={skinType ?? ""} className={inputClass}>
            <option value="">選ばない</option>
            {Object.entries(SKIN_TYPE_LABEL).map(([v, label]) => (
              <option key={v} value={v}>
                {label}
              </option>
            ))}
          </select>
        </Field>
      </section>

      <FormMessage />
      <div>
        <SubmitButton pendingLabel="登録しています…">使用商品として登録する</SubmitButton>
      </div>
    </ActionForm>
  );
}
