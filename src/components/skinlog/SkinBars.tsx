import { SKIN_ITEMS, type SkinScores } from "@/lib/skinlog/constants";

/** 6項目を横棒で。4以上（気になる側）はテラコッタ、それ以外は濃い緑。未評価は棒を出さない */
export function SkinBars({ log }: { log: Partial<SkinScores> }) {
  return (
    <dl className="flex flex-col gap-3 text-sm">
      {SKIN_ITEMS.map((item) => {
        const v = log[item.key] ?? null;
        return (
          <div key={item.key} className="grid grid-cols-[72px_1fr_56px] items-center gap-3">
            <dt>{item.label}</dt>
            <dd className="h-2.5 overflow-hidden rounded-md bg-[#EEE9E1]" aria-hidden="true">
              {v != null ? (
                <span
                  className="block h-full rounded-md"
                  style={{ width: `${v * 20}%`, background: v >= 4 ? "#C4704C" : "#1E3226" }}
                />
              ) : null}
            </dd>
            <dd className="text-right font-bold">{v ?? <span className="text-[13px] font-normal text-muted">未評価</span>}</dd>
          </div>
        );
      })}
    </dl>
  );
}
