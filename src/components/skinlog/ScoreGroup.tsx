"use client";

import { useState } from "react";

export interface ScoreItem {
  name: string;
  label: string;
  hint?: string;
}

/**
 * 1〜5 をタップで選ぶ項目の集まり。もう一度押すと未評価（空）に戻る。
 * 選んだ値は hidden の input で送る。未評価は空のまま送られ、0点にはならない。
 */
export function ScoreGroup({
  items,
  defaults = {},
  low,
  high,
  showCount = true,
}: {
  items: ScoreItem[];
  defaults?: Record<string, number | null | undefined>;
  /** 1 の意味（例：気にならない） */
  low: string;
  /** 5 の意味（例：とても気になる） */
  high: string;
  showCount?: boolean;
}) {
  const [vals, setVals] = useState<Record<string, number | null>>(() =>
    Object.fromEntries(items.map((i) => [i.name, defaults[i.name] ?? null])),
  );
  const done = items.filter((i) => vals[i.name] != null).length;

  return (
    <div className="flex flex-col gap-5">
      {showCount ? (
        <p className="text-sm text-muted" aria-live="polite">
          入力済み {done} / {items.length}
        </p>
      ) : null}
      {items.map((item) => (
        <fieldset key={item.name} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
          <legend className="float-left flex min-w-40 flex-col">
            <span className="font-bold">{item.label}</span>
            {item.hint ? <span className="text-[13px] text-muted">{item.hint}</span> : null}
          </legend>
          <input type="hidden" name={item.name} value={vals[item.name] ?? ""} />
          <span className="flex gap-2">
            {[1, 2, 3, 4, 5].map((n) => {
              const on = vals[item.name] === n;
              return (
                <button
                  key={n}
                  type="button"
                  aria-pressed={on}
                  aria-label={`${item.label} ${n}（${n === 1 ? low : n === 5 ? high : `${n}段階目`}）`}
                  onClick={() => setVals((v) => ({ ...v, [item.name]: v[item.name] === n ? null : n }))}
                  className={`size-12 cursor-pointer rounded-md font-bold ${
                    on ? "border-2 border-forest bg-forest text-white" : "border border-line-strong bg-surface text-ink hover:border-forest"
                  }`}
                >
                  {n}
                </button>
              );
            })}
          </span>
        </fieldset>
      ))}
      <p className="text-[13px] text-muted">
        1＝{low} 〜 5＝{high}。選ばなかった項目は「未評価」として保存され、0点にはなりません。もう一度押すと選択を外せます。
      </p>
    </div>
  );
}
