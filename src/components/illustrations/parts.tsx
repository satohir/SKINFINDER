/*
 * イラスト用の小さな部品（自作の SVG。外部素材は使っていない）。
 * 色は呼び出し側から CSS 変数（var(--color-…)）などで渡す。
 */

const SQRT3 = Math.sqrt(3);

const round = (n: number) => Math.round(n * 10) / 10;

/** 頂点が上を向いた六角形の頂点。k=0 が真上、時計回りに 60 度ずつ */
function hexVertex(cx: number, cy: number, r: number, k: number) {
  const a = ((-90 + 60 * k) * Math.PI) / 180;
  return { x: cx + Math.cos(a) * r, y: cy + Math.sin(a) * r, angle: a };
}

function hexPoints(cx: number, cy: number, r: number) {
  return Array.from({ length: 6 }, (_, k) => {
    const v = hexVertex(cx, cy, r, k);
    return `${round(v.x)},${round(v.y)}`;
  }).join(" ");
}

type Chain = {
  /** どの環から出すか（rings の番号） */
  ring: number;
  /** どの頂点から出すか（0=上、時計回り） */
  vertex: number;
  /** 折れ線の本数 */
  steps: number;
  /** 最初の折れ曲がりの向き */
  turn?: 1 | -1;
};

/**
 * 化学構造式ふうの模様。rings は [列, 行]（行が奇数なら半個ずれる）で、隣どうしは辺を共有する。
 * 実在の成分の構造式ではなく、雰囲気を出すための図案。
 */
export function Molecule({
  x,
  y,
  r,
  rings,
  chains = [],
  doubleBonds = [],
  stroke,
  accent,
  strokeWidth = 1.2,
  dots = [],
}: {
  x: number;
  y: number;
  r: number;
  rings: [number, number][];
  chains?: Chain[];
  /** 内側に二重線を引く [環の番号, 辺の番号(0〜5)] */
  doubleBonds?: [number, number][];
  stroke: string;
  accent?: string;
  strokeWidth?: number;
  /** 原子の丸をつける [環の番号, 頂点の番号] */
  dots?: [number, number][];
}) {
  const centers = rings.map(([col, row]) => ({
    cx: x + (col + (Math.abs(row) % 2 ? 0.5 : 0)) * r * SQRT3,
    cy: y + row * 1.5 * r,
  }));

  const chainPaths = chains.map((c) => {
    const center = centers[c.ring];
    const start = hexVertex(center.cx, center.cy, r, c.vertex);
    let px = start.x;
    let py = start.y;
    let angle = start.angle;
    let d = `M${round(px)},${round(py)}`;
    let turn = c.turn ?? 1;
    const ends: { x: number; y: number }[] = [];
    for (let i = 0; i < c.steps; i++) {
      const a = i === 0 ? angle : angle + (turn * Math.PI) / 3;
      px += Math.cos(a) * r;
      py += Math.sin(a) * r;
      d += ` L${round(px)},${round(py)}`;
      if (i > 0) {
        angle = a;
        turn = turn === 1 ? -1 : 1;
      }
      ends.push({ x: px, y: py });
    }
    return { d, end: ends[ends.length - 1] };
  });

  return (
    <g fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeLinejoin="round" strokeLinecap="round">
      {centers.map((c, i) => (
        <polygon key={`r${i}`} points={hexPoints(c.cx, c.cy, r)} />
      ))}
      {doubleBonds.map(([ring, edge], i) => {
        const c = centers[ring];
        const a = hexVertex(c.cx, c.cy, r * 0.74, edge);
        const b = hexVertex(c.cx, c.cy, r * 0.74, (edge + 1) % 6);
        return <line key={`d${i}`} x1={round(a.x)} y1={round(a.y)} x2={round(b.x)} y2={round(b.y)} />;
      })}
      {chainPaths.map((p, i) => (
        <path key={`c${i}`} d={p.d} />
      ))}
      {accent
        ? chainPaths.map((p, i) => (
            <circle key={`e${i}`} cx={round(p.end.x)} cy={round(p.end.y)} r={r * 0.16} fill={accent} stroke="none" />
          ))
        : null}
      {dots.map(([ring, k], i) => {
        const c = centers[ring];
        const v = hexVertex(c.cx, c.cy, r, k);
        return <circle key={`o${i}`} cx={round(v.x)} cy={round(v.y)} r={r * 0.13} fill={stroke} stroke="none" />;
      })}
    </g>
  );
}

/** 葉っぱ1枚。(x, y) が付け根、angle は度 */
export function Leaf({
  x,
  y,
  length,
  angle,
  fill,
  stroke,
  strokeWidth = 1.2,
}: {
  x: number;
  y: number;
  length: number;
  angle: number;
  fill?: string;
  stroke: string;
  strokeWidth?: number;
}) {
  const l = length;
  const w = l * 0.3;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle})`}>
      <path
        d={`M0,0 C${l * 0.25},${-w} ${l * 0.72},${-w} ${l},0 C${l * 0.72},${w} ${l * 0.25},${w} 0,0 Z`}
        fill={fill ?? "none"}
        stroke={stroke}
        strokeWidth={strokeWidth}
        strokeLinejoin="round"
      />
      <path d={`M0,0 L${l * 0.88},0`} stroke={stroke} strokeWidth={strokeWidth * 0.8} strokeLinecap="round" />
    </g>
  );
}

/** 小さなきらめき（十字の光） */
export function Sparkle({ x, y, size, fill }: { x: number; y: number; size: number; fill: string }) {
  const s = size;
  const t = s * 0.18;
  return (
    <path
      d={`M${x},${y - s} C${x + t},${y - t} ${x + t},${y - t} ${x + s},${y} C${x + t},${y + t} ${x + t},${y + t} ${x},${y + s} C${x - t},${y + t} ${x - t},${y + t} ${x - s},${y} C${x - t},${y - t} ${x - t},${y - t} ${x},${y - s} Z`}
      fill={fill}
    />
  );
}
