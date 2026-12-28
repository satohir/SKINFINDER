// 1〜5 の値を6角形などのレーダーチャートで描く（SVG。外部ライブラリなし）
// 未入力（null）は 0 として描かず、その軸を「未評価」と示す

export interface RadarSeries {
  name: string;
  values: (number | null)[];
  color: string;
  dashed?: boolean;
  fillOpacity?: number;
  strokeWidth?: number;
}

const CX = 160;
const CY = 140;
const R = 100;
const MAX = 5;

function point(i: number, n: number, v: number): [number, number] {
  const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
  const r = (R * v) / MAX;
  return [CX + r * Math.cos(a), CY + r * Math.sin(a)];
}

const fmt = (p: [number, number]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

function labelPos(i: number, n: number) {
  const [x, y] = point(i, n, MAX + 0.55);
  const anchor = Math.abs(x - CX) < 4 ? "middle" : x > CX ? "start" : "end";
  return { x, y: y + 4, anchor } as const;
}

export function RadarChart({
  axes,
  series,
  title,
}: {
  axes: string[];
  series: RadarSeries[];
  /** 読み上げ用の説明（先頭につく） */
  title: string;
}) {
  const n = axes.length;
  const missingEverywhere = axes.map((_, i) => series.every((s) => s.values[i] == null));
  const aria =
    `${title}。` +
    series
      .map((s) => `${s.name}：${axes.map((a, i) => `${a}${s.values[i] ?? "未評価"}`).join(" ")}`)
      .join("。");

  return (
    <svg viewBox="-30 0 380 280" className="h-auto w-full max-w-[420px]" role="img" aria-label={aria}>
      {[5, 4, 3, 2, 1].map((lv) => (
        <polygon
          key={lv}
          points={axes.map((_, i) => fmt(point(i, n, lv))).join(" ")}
          fill={lv === 5 ? "#F6F2EC" : "none"}
          stroke="#D9D2C6"
        />
      ))}
      <path d={axes.map((_, i) => `M${CX} ${CY} L${fmt(point(i, n, MAX)).replace(",", " ")}`).join(" ")} stroke="#D9D2C6" />

      {series.map((s) => {
        const pts = s.values.map((v, i) => (v == null ? null : point(i, n, v)));
        const present = pts.filter((p): p is [number, number] => p !== null);
        const complete = present.length === n;
        // 未評価の軸をまたがないように、続いている点だけを線でつなぐ
        const segments: [number, number][][] = [];
        if (!complete) {
          let cur: [number, number][] = [];
          const start = pts.findIndex((p) => p === null);
          for (let k = 1; k <= n; k++) {
            const p = pts[(start + k) % n];
            if (p) cur.push(p);
            else if (cur.length) {
              segments.push(cur);
              cur = [];
            }
          }
          if (cur.length) segments.push(cur);
        }
        const dash = s.dashed ? "6 4" : undefined;
        const sw = s.strokeWidth ?? 2.5;
        return (
          <g key={s.name}>
            {present.length >= 3 ? (
              <polygon
                points={present.map(fmt).join(" ")}
                fill={s.color}
                fillOpacity={s.fillOpacity ?? 0.16}
                stroke={complete ? s.color : "none"}
                strokeWidth={sw}
                strokeDasharray={dash}
              />
            ) : null}
            {segments.map((seg, k) =>
              seg.length === 1 ? (
                <circle key={k} cx={seg[0][0]} cy={seg[0][1]} r={3.5} fill={s.color} />
              ) : (
                <polyline key={k} points={seg.map(fmt).join(" ")} fill="none" stroke={s.color} strokeWidth={sw} strokeDasharray={dash} />
              ),
            )}
            {present.map((p, k) => (
              <circle key={`p${k}`} cx={p[0]} cy={p[1]} r={2.5} fill={s.color} />
            ))}
          </g>
        );
      })}

      {axes.map((a, i) => {
        const { x, y, anchor } = labelPos(i, n);
        const tip = point(i, n, MAX);
        return (
          <g key={a}>
            {missingEverywhere[i] ? (
              <circle cx={tip[0]} cy={tip[1]} r={5} fill="#FFFFFF" stroke="#62675F" strokeDasharray="2 2" />
            ) : null}
            <text x={x} y={y} textAnchor={anchor} fontSize="13" fill={missingEverywhere[i] ? "#62675F" : "#1E2620"}>
              {missingEverywhere[i] ? `${a}（未評価）` : a}
            </text>
          </g>
        );
      })}
    </svg>
  );
}

/** 凡例の線（チャートの色・破線とそろえる） */
export function LegendLine({ color, dashed, label }: { color: string; dashed?: boolean; label: string }) {
  return (
    <span className="flex items-center gap-1.5">
      <svg width="28" height="8" aria-hidden="true">
        <path d="M0 4 L28 4" stroke={color} strokeWidth={dashed ? 2 : 3} strokeDasharray={dashed ? "6 4" : undefined} />
      </svg>
      {label}
    </span>
  );
}
