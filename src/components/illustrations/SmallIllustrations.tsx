import { Leaf, Molecule, Sparkle } from "./parts";

/*
 * 生成りや白の上に置く小さなイラスト（自作の SVG）。
 * 線は濃い緑、差し色はテラコッタ、面はうすい緑。
 */

const INK = "var(--color-forest)";
const SOFT = "var(--color-forest-soft)";
const TERRACOTTA = "var(--color-terracotta)";
const TERRACOTTA_DEEP = "var(--color-terracotta-deep)";
const OLIVE = "var(--color-olive)";
const PAPER = "var(--color-paper)";

type Props = { className?: string };

const svgProps = { "aria-hidden": true, focusable: "false" } as const;

/* ---------- 「肌ログでできること」のアイコン ---------- */

/** 01 記録する：メモ帳と1〜5の目盛り */
export function IconRecord({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...svgProps}>
      <circle cx="34" cy="34" r="26" fill={SOFT} />
      <rect x="14" y="12" width="32" height="40" rx="3" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <g stroke={INK} strokeWidth="1.6" strokeLinecap="round">
        <line x1="21" y1="9" x2="21" y2="15" />
        <line x1="30" y1="9" x2="30" y2="15" />
        <line x1="39" y1="9" x2="39" y2="15" />
      </g>
      {[24, 33, 42].map((y, row) => (
        <g key={y}>
          {[0, 1, 2, 3, 4].map((i) => (
            <circle
              key={i}
              cx={20 + i * 5}
              cy={y}
              r="1.7"
              fill={i === [2, 1, 3][row] ? TERRACOTTA_DEEP : "none"}
              stroke={i === [2, 1, 3][row] ? "none" : INK}
              strokeWidth="1"
            />
          ))}
        </g>
      ))}
      <path d="M44,50 L56,30 L59,32 L47,52 L43,54 Z" fill={TERRACOTTA} stroke={INK} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

/** 02 比べる：重なった2つのレーダー */
export function IconCompare({ className }: Props) {
  const pt = (i: number, s: number) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(32 + Math.cos(a) * 22 * s).toFixed(1)},${(33 + Math.sin(a) * 22 * s).toFixed(1)}`;
  };
  const poly = (vals: number[]) => vals.map((v, i) => pt(i, v)).join(" ");
  return (
    <svg viewBox="0 0 64 64" className={className} {...svgProps}>
      <circle cx="32" cy="33" r="28" fill={SOFT} />
      <polygon points={poly([1, 1, 1, 1, 1, 1])} fill="none" stroke={INK} strokeOpacity="0.35" strokeWidth="1" />
      <polygon points={poly([0.5, 0.5, 0.5, 0.5, 0.5, 0.5])} fill="none" stroke={INK} strokeOpacity="0.25" strokeWidth="1" />
      <polygon
        points={poly([0.8, 0.6, 0.85, 0.55, 0.75, 0.7])}
        fill="none"
        stroke={TERRACOTTA_DEEP}
        strokeWidth="1.6"
        strokeDasharray="3 2.5"
        strokeLinejoin="round"
      />
      <polygon
        points={poly([0.5, 0.4, 0.55, 0.35, 0.45, 0.5])}
        fill={INK}
        fillOpacity="0.16"
        stroke={INK}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/** 03 記録と成分を並べる：虫めがねと構造式 */
export function IconIngredient({ className }: Props) {
  return (
    <svg viewBox="0 0 64 64" className={className} {...svgProps}>
      <circle cx="32" cy="32" r="28" fill={SOFT} />
      <circle cx="28" cy="28" r="15" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <Molecule
        x={24}
        y={26}
        r={5.5}
        rings={[
          [0, 0],
          [1, 0],
        ]}
        chains={[{ ring: 1, vertex: 2, steps: 1 }]}
        doubleBonds={[[0, 3]]}
        stroke={INK}
        accent={TERRACOTTA_DEEP}
        strokeWidth={1.2}
      />
      <path d="M39,39 L52,52" stroke={INK} strokeWidth="4" strokeLinecap="round" />
      <path d="M39,39 L52,52" stroke={TERRACOTTA} strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

/* ---------- 成分データベースのイラスト ---------- */

/** 試験管立てと構造式、植物 */
export function IngredientsIllustration({ className }: Props) {
  const tubes = [
    { x: 86, level: 120, fill: INK, opacity: 0.75 },
    { x: 130, level: 104, fill: OLIVE, opacity: 0.7 },
    { x: 174, level: 136, fill: TERRACOTTA, opacity: 0.85 },
  ];
  return (
    <svg viewBox="0 0 320 260" className={className} {...svgProps}>
      <circle cx="252" cy="70" r="44" fill={TERRACOTTA} fillOpacity="0.22" />
      <Molecule
        x={228}
        y={52}
        r={17}
        rings={[
          [0, 0],
          [1, 0],
          [1, 1],
        ]}
        chains={[
          { ring: 0, vertex: 5, steps: 2, turn: -1 },
          { ring: 2, vertex: 2, steps: 2 },
        ]}
        doubleBonds={[
          [0, 2],
          [2, 5],
        ]}
        stroke={INK}
        accent={TERRACOTTA_DEEP}
      />

      {/* 試験管 */}
      {tubes.map((t) => (
        <g key={t.x}>
          <path d={`M${t.x},64 V187 A12,12 0 0 0 ${t.x + 24},187 V64 Z`} fill={PAPER} fillOpacity="0.7" />
          <path
            d={`M${t.x + 2},${t.level} H${t.x + 22} V187 A10,10 0 0 1 ${t.x + 2},187 Z`}
            fill={t.fill}
            fillOpacity={t.opacity}
          />
          <path d={`M${t.x},64 V187 A12,12 0 0 0 ${t.x + 24},187 V64`} fill="none" stroke={INK} strokeWidth="1.6" />
          <path d={`M${t.x - 4},64 H${t.x + 28}`} stroke={INK} strokeWidth="1.8" strokeLinecap="round" />
          <path d={`M${t.x + 6},78 V170`} stroke={PAPER} strokeOpacity="0.8" strokeWidth="2" strokeLinecap="round" />
        </g>
      ))}

      {/* 試験管立て */}
      <rect x="62" y="150" width="152" height="12" rx="2" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <g stroke={INK} strokeWidth="1.6" strokeLinecap="round">
        <line x1="70" y1="162" x2="70" y2="226" />
        <line x1="206" y1="162" x2="206" y2="226" />
        <line x1="62" y1="226" x2="214" y2="226" />
      </g>

      {/* 植物 */}
      <path d="M262,226 C258,196 250,176 236,160" fill="none" stroke={INK} strokeWidth="1.4" strokeLinecap="round" />
      <Leaf x={258} y={204} length={28} angle={-40} fill={SOFT} stroke={INK} />
      <Leaf x={254} y={188} length={26} angle={-155} fill={OLIVE} stroke={INK} />
      <Leaf x={244} y={172} length={22} angle={-50} fill={SOFT} stroke={INK} />
      <Leaf x={236} y={160} length={18} angle={-140} fill={OLIVE} stroke={INK} />

      <path d="M40,226 H290" stroke={INK} strokeOpacity="0.4" strokeWidth="1" />
      <Sparkle x={52} y={60} size={6} fill={TERRACOTTA_DEEP} />
      <Sparkle x={288} y={140} size={4} fill={INK} />
    </svg>
  );
}

/* ---------- プライバシーのイラスト ---------- */

/** 閉じたノートとしおり */
export function PrivateNoteIllustration({ className }: Props) {
  return (
    <svg viewBox="0 0 160 140" className={className} {...svgProps}>
      <circle cx="84" cy="70" r="58" fill={PAPER} />
      <rect x="46" y="26" width="70" height="92" rx="4" fill={INK} />
      <rect x="52" y="26" width="64" height="92" rx="3" fill="none" stroke={PAPER} strokeOpacity="0.25" />
      <rect x="104" y="26" width="6" height="92" fill={TERRACOTTA} />
      <path d="M92,118 V132 L97,127 L102,132 V118 Z" fill={TERRACOTTA_DEEP} />
      <rect x="62" y="48" width="38" height="20" rx="2" fill={PAPER} />
      <line x1="68" y1="55" x2="94" y2="55" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
      <line x1="68" y1="61" x2="86" y2="61" stroke={INK} strokeWidth="1.2" strokeLinecap="round" />
      <path d="M40,120 C34,104 36,92 44,82" fill="none" stroke={INK} strokeWidth="1.3" strokeLinecap="round" />
      <Leaf x={39} y={104} length={18} angle={-150} fill={OLIVE} stroke={INK} />
      <Leaf x={41} y={92} length={16} angle={-35} fill={SOFT} stroke={INK} />
      <Sparkle x={128} y={34} size={5} fill={TERRACOTTA_DEEP} />
    </svg>
  );
}

/* ---------- 各ページの見出しの横 ---------- */

export type PageMotifKind = "log" | "products" | "ingredients";

/** 見出しの右に置く小さな絵（スマホでは出さない） */
export function PageMotif({ kind, className }: Props & { kind: PageMotifKind }) {
  return (
    <svg viewBox="0 0 220 140" className={className} {...svgProps}>
      <circle cx="118" cy="72" r="58" fill={SOFT} />
      <circle cx="170" cy="40" r="20" fill={TERRACOTTA} fillOpacity="0.85" />
      {kind === "log" ? <LogMotif /> : kind === "products" ? <ProductsMotif /> : <IngredientsMotif />}
      <path d="M40,128 H200" stroke={INK} strokeOpacity="0.4" strokeWidth="1" />
    </svg>
  );
}

/** 開いたノートとチャート */
function LogMotif() {
  const pt = (i: number, s: number) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(146 + Math.cos(a) * 20 * s).toFixed(1)},${(88 + Math.sin(a) * 20 * s).toFixed(1)}`;
  };
  return (
    <g>
      <path d="M68,60 L118,54 L118,124 L68,128 Z" fill={PAPER} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <path d="M118,54 L172,60 L172,128 L118,124 Z" fill={PAPER} stroke={INK} strokeWidth="1.5" strokeLinejoin="round" />
      <g stroke={INK} strokeOpacity="0.55" strokeWidth="1.1" strokeLinecap="round">
        <line x1="78" y1="74" x2="108" y2="71" />
        <line x1="78" y1="84" x2="108" y2="81" />
        <line x1="78" y1="94" x2="100" y2="92" />
        <line x1="78" y1="104" x2="106" y2="102" />
      </g>
      <polygon points={[0, 1, 2, 3, 4, 5].map((i) => pt(i, 1)).join(" ")} fill="none" stroke={INK} strokeOpacity="0.35" />
      <polygon
        points={[0.7, 0.5, 0.8, 0.45, 0.6, 0.75].map((v, i) => pt(i, v)).join(" ")}
        fill={TERRACOTTA}
        fillOpacity="0.35"
        stroke={TERRACOTTA_DEEP}
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path d="M176,118 L196,84 L200,86 L180,120 L175,123 Z" fill={OLIVE} stroke={INK} strokeWidth="1.3" strokeLinejoin="round" />
    </g>
  );
}

/** 無地のクリーム容器とスポイト瓶（実在の商品ではない） */
function ProductsMotif() {
  return (
    <g>
      <rect x="66" y="96" width="58" height="32" rx="6" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      <rect x="62" y="84" width="66" height="14" rx="4" fill={TERRACOTTA} stroke={INK} strokeWidth="1.5" />
      <line x1="80" y1="112" x2="110" y2="112" stroke={INK} strokeOpacity="0.5" strokeWidth="1.2" strokeLinecap="round" />
      <rect x="138" y="72" width="34" height="56" rx="7" fill={PAPER} stroke={INK} strokeWidth="1.5" />
      <rect x="138" y="100" width="34" height="28" rx="7" fill={OLIVE} fillOpacity="0.35" />
      <rect x="147" y="62" width="16" height="10" fill={INK} />
      <path d="M150,62 V48 A5,7 0 0 1 160,48 V62 Z" fill={TERRACOTTA} stroke={INK} strokeWidth="1.4" />
      <rect x="144" y="82" width="22" height="16" rx="1.5" fill={SOFT} />
      <Leaf x={186} y={128} length={22} angle={-70} fill={OLIVE} stroke={INK} />
      <Leaf x={190} y={124} length={18} angle={-30} fill={SOFT} stroke={INK} />
    </g>
  );
}

/** 試験管と構造式 */
function IngredientsMotif() {
  return (
    <g>
      <Molecule
        x={74}
        y={64}
        r={14}
        rings={[
          [0, 0],
          [1, 0],
        ]}
        chains={[
          { ring: 1, vertex: 2, steps: 2, turn: -1 },
          { ring: 0, vertex: 5, steps: 1 },
        ]}
        doubleBonds={[[0, 3]]}
        stroke={INK}
        accent={TERRACOTTA_DEEP}
      />
      {[132, 160].map((x, i) => (
        <g key={x}>
          <path d={`M${x + 2},${i ? 98 : 86} H${x + 18} V114 A8,8 0 0 1 ${x + 2},114 Z`} fill={i ? TERRACOTTA : OLIVE} fillOpacity="0.75" />
          <path d={`M${x},46 V114 A10,10 0 0 0 ${x + 20},114 V46`} fill="none" stroke={INK} strokeWidth="1.5" />
          <path d={`M${x - 3},46 H${x + 23}`} stroke={INK} strokeWidth="1.7" strokeLinecap="round" />
        </g>
      ))}
    </g>
  );
}

/* ---------- エラー・ページが見つからないとき ---------- */

/** 空のシャーレと虫めがね */
export function EmptyDishIllustration({ className }: Props) {
  return (
    <svg viewBox="0 0 260 200" className={className} {...svgProps}>
      <circle cx="130" cy="100" r="84" fill={SOFT} />
      <circle cx="196" cy="48" r="22" fill={TERRACOTTA} fillOpacity="0.85" />
      <ellipse cx="118" cy="142" rx="74" ry="20" fill={PAPER} stroke={INK} strokeWidth="1.6" />
      <ellipse cx="118" cy="138" rx="62" ry="13" fill="none" stroke={INK} strokeOpacity="0.45" strokeWidth="1.1" />
      <circle cx="170" cy="96" r="22" fill={PAPER} fillOpacity="0.6" stroke={INK} strokeWidth="1.6" />
      <path d="M186,112 L206,134" stroke={INK} strokeWidth="5" strokeLinecap="round" />
      <path d="M186,112 L206,134" stroke={TERRACOTTA} strokeWidth="2" strokeLinecap="round" />
      <g opacity="0.55">
        <Molecule x={64} y={64} r={12} rings={[[0, 0]]} chains={[{ ring: 0, vertex: 1, steps: 2 }]} stroke={INK} />
      </g>
      <Sparkle x={104} y={110} size={5} fill={TERRACOTTA_DEEP} />
      <Sparkle x={222} y={88} size={4} fill={INK} />
    </svg>
  );
}
