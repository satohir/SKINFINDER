import { Leaf, Molecule, Sparkle } from "./parts";

const LINE = "var(--color-on-forest)";
const TERRACOTTA = "var(--color-terracotta)";
const OLIVE = "var(--color-olive)";

/**
 * トップのヒーロー右側のイラスト（濃い緑の上に置く）。
 * アーチの中に、フラスコと植物、スポイト瓶、シャーレ、構造式ふうの模様。
 * 左下は「今日の肌」カードが重なるので、主な絵は上と右に寄せている。
 */
export function HeroIllustration({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 400 440" className={className} aria-hidden="true" focusable="false">
      {/* アーチ */}
      <path d="M30,440 V200 A170,170 0 0 1 370,200 V440 Z" fill="var(--color-forest-line)" fillOpacity="0.55" />
      <path
        d="M48,440 V200 A152,152 0 0 1 352,200 V440"
        fill="none"
        stroke={LINE}
        strokeOpacity="0.22"
        strokeWidth="1"
      />

      {/* 目盛り */}
      <g stroke={LINE} strokeOpacity="0.45" strokeWidth="1" strokeLinecap="round">
        {Array.from({ length: 8 }, (_, i) => {
          const y = 190 + i * 12;
          return <line key={y} x1="48" y1={y} x2={i % 3 === 0 ? 62 : 56} y2={y} />;
        })}
      </g>
      <text
        x="0"
        y="0"
        transform="translate(78 272) rotate(-90)"
        fill={LINE}
        fillOpacity="0.55"
        fontFamily="var(--font-serif), serif"
        fontSize="9"
        letterSpacing="3"
      >
        SKIN LAB NOTE
      </text>

      {/* テラコッタの丸と軌道 */}
      <circle cx="286" cy="128" r="50" fill={TERRACOTTA} fillOpacity="0.92" />
      <circle cx="286" cy="128" r="66" fill="none" stroke={LINE} strokeOpacity="0.35" strokeDasharray="2 6" />

      {/* 構造式ふうの模様 */}
      <g opacity="0.75">
        <Molecule
          x={104}
          y={112}
          r={19}
          rings={[
            [0, 0],
            [1, 0],
            [0, 1],
          ]}
          chains={[
            { ring: 0, vertex: 5, steps: 2, turn: 1 },
            { ring: 2, vertex: 3, steps: 2, turn: -1 },
          ]}
          doubleBonds={[
            [0, 1],
            [1, 3],
          ]}
          dots={[[1, 1]]}
          stroke={LINE}
          accent={TERRACOTTA}
        />
      </g>

      {/* 植物 */}
      <path d="M240,112 C237,88 224,68 202,52" fill="none" stroke={LINE} strokeWidth="1.4" strokeLinecap="round" />
      <Leaf x={238} y={96} length={30} angle={-32} fill={OLIVE} stroke={LINE} />
      <Leaf x={231} y={78} length={28} angle={-158} fill={OLIVE} stroke={LINE} />
      <Leaf x={216} y={62} length={24} angle={-48} fill={OLIVE} stroke={LINE} />
      <Leaf x={202} y={52} length={22} angle={-150} fill={OLIVE} stroke={LINE} />

      {/* 丸底フラスコ */}
      <circle cx="240" cy="220" r="62" fill={LINE} fillOpacity="0.07" />
      <path
        d="M178.5,228 C198,219 214,236 240,228 S282,219 301.5,228 A62,62 0 0 1 178.5,228 Z"
        fill={TERRACOTTA}
        fillOpacity="0.6"
      />
      <path
        d="M226,110 V159.6 A62,62 0 1 0 254,159.6 V110"
        fill="none"
        stroke={LINE}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
      <path d="M220,110 H260" stroke={LINE} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M197,186 A50,50 0 0 0 192,246" fill="none" stroke={LINE} strokeOpacity="0.55" strokeWidth="2.2" strokeLinecap="round" />
      <g stroke={LINE} strokeOpacity="0.6" strokeWidth="1" strokeLinecap="round">
        <line x1="226" y1="126" x2="233" y2="126" />
        <line x1="226" y1="138" x2="231" y2="138" />
        <line x1="226" y1="150" x2="233" y2="150" />
      </g>
      <g fill="none" stroke={LINE} strokeWidth="1">
        <circle cx="232" cy="252" r="4" />
        <circle cx="258" cy="262" r="3" />
        <circle cx="250" cy="242" r="2.4" />
      </g>

      {/* スポイト瓶（無地。実在の商品ではない） */}
      <rect x="318" y="340" width="50" height="52" rx="8" fill={TERRACOTTA} fillOpacity="0.35" />
      <rect x="318" y="290" width="50" height="102" rx="10" fill={LINE} fillOpacity="0.08" stroke={LINE} strokeWidth="1.5" />
      <rect x="333" y="273" width="20" height="17" fill="none" stroke={LINE} strokeWidth="1.5" />
      <rect x="329" y="259" width="28" height="14" rx="2" fill="var(--color-forest)" stroke={LINE} strokeWidth="1.5" />
      <path d="M334,259 V240 A9,11 0 0 1 352,240 V259 Z" fill={TERRACOTTA} stroke={LINE} strokeWidth="1.5" />
      <rect x="326" y="316" width="34" height="34" rx="2" fill="var(--color-paper)" fillOpacity="0.92" />
      <g stroke="var(--color-forest)" strokeWidth="1.4" strokeLinecap="round">
        <line x1="332" y1="327" x2="354" y2="327" />
        <line x1="332" y1="335" x2="348" y2="335" />
      </g>

      {/* シャーレ */}
      <ellipse cx="292" cy="420" rx="60" ry="14" fill={LINE} fillOpacity="0.08" stroke={LINE} strokeWidth="1.4" />
      <ellipse cx="292" cy="417" rx="50" ry="9" fill="none" stroke={LINE} strokeOpacity="0.5" strokeWidth="1" />
      <ellipse cx="276" cy="416" rx="7" ry="3" fill={TERRACOTTA} />
      <ellipse cx="300" cy="419" rx="5" ry="2.2" fill={TERRACOTTA} fillOpacity="0.8" />
      <ellipse cx="315" cy="414" rx="3.5" ry="1.6" fill={LINE} fillOpacity="0.7" />

      {/* 床の線ときらめき */}
      <path d="M60,434 H380" stroke={LINE} strokeOpacity="0.3" strokeWidth="1" />
      <Sparkle x={152} y={66} size={7} fill={TERRACOTTA} />
      <Sparkle x={346} y={214} size={5} fill={LINE} />
      <Sparkle x={112} y={252} size={4} fill={LINE} />
    </svg>
  );
}

/** ヒーローの背景に薄く敷く構造式ふうの模様（currentColor で描く） */
export function MoleculeField({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 640 420" className={className} aria-hidden="true" focusable="false">
      <Molecule
        x={70}
        y={90}
        r={26}
        rings={[
          [0, 0],
          [1, 0],
          [1, 1],
        ]}
        chains={[
          { ring: 1, vertex: 1, steps: 3 },
          { ring: 0, vertex: 4, steps: 2, turn: -1 },
        ]}
        doubleBonds={[
          [0, 2],
          [2, 4],
        ]}
        stroke="currentColor"
        strokeWidth={1.4}
      />
      <Molecule
        x={360}
        y={300}
        r={22}
        rings={[
          [0, 0],
          [1, 0],
        ]}
        chains={[
          { ring: 1, vertex: 2, steps: 3, turn: -1 },
          { ring: 0, vertex: 5, steps: 2 },
        ]}
        doubleBonds={[[0, 3]]}
        stroke="currentColor"
        strokeWidth={1.4}
      />
      <Molecule
        x={520}
        y={70}
        r={18}
        rings={[[0, 0]]}
        chains={[
          { ring: 0, vertex: 0, steps: 2 },
          { ring: 0, vertex: 3, steps: 2, turn: -1 },
        ]}
        doubleBonds={[[0, 1]]}
        stroke="currentColor"
        strokeWidth={1.4}
      />
      <g fill="currentColor">
        <circle cx="250" cy="70" r="2.5" />
        <circle cx="270" cy="96" r="1.8" />
        <circle cx="180" cy="330" r="2.2" />
        <circle cx="590" cy="250" r="2.5" />
      </g>
    </svg>
  );
}
