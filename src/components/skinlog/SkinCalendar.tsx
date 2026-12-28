import Link from "next/link";
import { monthInfo } from "@/lib/skinlog/dates";

// その日の6項目の平均で色分け（気にならない ← → 気になる）
const LEVELS = [
  { max: 1.5, bg: "#C6D3C4", label: "気にならない" },
  { max: 2.5, bg: "#E1E8DE", label: "あまり気にならない" },
  { max: 3.5, bg: "#F2DFD2", label: "やや気になる" },
  { max: 5, bg: "#E3A886", label: "気になる" },
];

function level(avg: number) {
  return LEVELS.find((l) => avg <= l.max) ?? LEVELS[LEVELS.length - 1];
}

export function SkinCalendar({
  ym,
  today,
  averages,
}: {
  ym: string;
  today: string;
  /** 日付 → 6項目の平均（未評価を除く）。メモだけの日は null */
  averages: Map<string, number | null>;
}) {
  const m = monthInfo(ym);
  const pad = (n: number) => String(n).padStart(2, "0");
  const cells: ({ date: string; day: number } | null)[] = [
    ...Array.from({ length: m.firstWeekday }, () => null),
    ...Array.from({ length: m.days }, (_, i) => ({ date: `${m.year}-${pad(m.month)}-${pad(i + 1)}`, day: i + 1 })),
  ];

  return (
    <div>
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">
          肌のカレンダー　{m.year}年{m.month}月
        </h2>
        <span className="flex flex-wrap items-center gap-1.5 text-xs text-muted" aria-hidden="true">
          気にならない
          {LEVELS.map((l) => (
            <span key={l.bg} className="size-3.5 rounded" style={{ background: l.bg }} />
          ))}
          気になる
        </span>
      </div>
      <nav aria-label="月を切り替える" className="mt-2 flex gap-4 text-sm">
        <Link href={`/log?month=${m.prev}`}>← 前の月</Link>
        {`${m.year}-${pad(m.month)}` < today.slice(0, 7) ? <Link href={`/log?month=${m.next}`}>次の月 →</Link> : null}
      </nav>
      <div className="mt-4 grid grid-cols-7 gap-1.5 text-center text-xs text-muted" aria-hidden="true">
        {["日", "月", "火", "水", "木", "金", "土"].map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <ol className="mt-1.5 grid grid-cols-7 gap-1.5" aria-label={`${m.year}年${m.month}月の記録`}>
        {cells.map((c, i) => {
          if (!c) return <li key={`e${i}`} aria-hidden="true" />;
          const has = averages.has(c.date);
          const avg = averages.get(c.date) ?? null;
          const lv = avg != null ? level(avg) : null;
          const isToday = c.date === today;
          const future = c.date > today;
          const desc = has ? (lv ? `記録あり、${lv.label}` : "記録あり（メモのみ）") : "記録なし";
          const style = {
            background: lv ? lv.bg : has ? "#F6F2EC" : "#FFFFFF",
            border: isToday ? "2px solid #1E3226" : has ? "1px solid transparent" : "1px dashed #CFC7BA",
          };
          const cls = "flex h-11 items-center justify-center rounded text-sm text-ink no-underline";
          return (
            <li key={c.date}>
              {future ? (
                <span className={`${cls} opacity-50`} style={style} aria-label={`${c.day}日`}>
                  {c.day}
                </span>
              ) : (
                <Link
                  href={`/log/record?date=${c.date}`}
                  className={`${cls} hover:text-ink hover:outline hover:outline-2 hover:outline-forest`}
                  style={style}
                  aria-label={`${m.month}月${c.day}日 ${desc}${isToday ? "（今日）" : ""}`}
                >
                  {c.day}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      <p className="mt-3 text-[13px] text-muted">
        色は、その日に記録した6項目の平均（未評価の項目を除く）。日付を押すと、その日の記録を見たり直したりできます。
      </p>
    </div>
  );
}
