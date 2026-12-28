import Link from "next/link";
import { HeroIllustration, MoleculeField } from "@/components/illustrations/HeroIllustration";
import {
  IconCompare,
  IconIngredient,
  IconRecord,
  IngredientsIllustration,
  PrivateNoteIllustration,
} from "@/components/illustrations/SmallIllustrations";

const SAMPLE_SCORES = [
  { label: "乾燥", value: 3 },
  { label: "皮脂", value: 2 },
  { label: "毛穴", value: 3 },
  { label: "肌荒れ", value: 2 },
  { label: "赤み", value: 2 },
  { label: "ごわつき", value: 3 },
];

const FEATURES = [
  { no: "01", title: "30秒で記録する", body: "6つの項目を1〜5でタップ。メモと写真は書きたい日だけ。", Icon: IconRecord },
  { no: "02", title: "使い始めと今を比べる", body: "肌の状態と使用感を、別々のチャートで見比べられます。", Icon: IconCompare },
  { no: "03", title: "記録と成分を並べる", body: "気に入った商品に共通する成分を、自分の記録から確かめられます。", Icon: IconIngredient },
];

/** 6項目（1〜5）のレーダーチャート。サンプル表示用 */
function SampleRadar() {
  const cx = 80;
  const cy = 80;
  const r = 60;
  const point = (i: number, scale: number) => {
    const a = (Math.PI / 3) * i - Math.PI / 2;
    return `${(cx + Math.cos(a) * r * scale).toFixed(1)},${(cy + Math.sin(a) * r * scale).toFixed(1)}`;
  };
  const ring = (scale: number) => SAMPLE_SCORES.map((_, i) => point(i, scale)).join(" ");
  const data = SAMPLE_SCORES.map((s, i) => point(i, s.value / 5)).join(" ");
  return (
    <svg width="150" height="150" viewBox="0 0 160 160" role="img" aria-label="肌コンディションのレーダーチャート（サンプル）">
      <polygon points={ring(1)} fill="none" stroke="var(--color-line)" />
      <polygon points={ring(0.6)} fill="none" stroke="var(--color-line)" />
      <polygon points={data} fill="var(--color-forest)" fillOpacity="0.14" stroke="var(--color-forest)" strokeWidth="2" />
    </svg>
  );
}

export default function Home() {
  return (
    <main>
      {/* ヒーロー */}
      <div className="relative overflow-hidden bg-forest text-on-forest">
        <MoleculeField className="pointer-events-none absolute -top-6 -left-24 w-[640px] max-w-none text-on-forest opacity-[0.07]" />
        <section className="relative mx-auto flex max-w-site flex-wrap items-center gap-14 px-6 pt-16 pb-20 sm:px-8">
          <div className="min-w-0 flex-[999_1_560px]">
            <p className="text-[13px] tracking-[0.28em] text-terracotta">MY SKIN LOG</p>
            <h1 className="mt-6 font-serif text-[32px] leading-[1.6] font-bold tracking-[0.04em] sm:text-[42px]">
              あなたの肌を、
              <br />
              いちばん知っているのはあなた。
            </h1>
            <p className="mt-7 max-w-[520px] text-on-forest-muted">
              使った化粧品と、その日の肌。1〜5をタップするだけの記録を重ねると、自分の肌の傾向が見えてきます。次の一本は、あなたの記録から。
            </p>
            <div className="mt-10 flex flex-wrap items-center gap-4">
              <Link
                href="/log"
                className="rounded-md bg-terracotta px-8 py-3.5 font-bold text-ink no-underline hover:bg-[#e89a78] hover:text-ink"
              >
                肌ログをはじめる
              </Link>
              <Link
                href="/ingredients"
                className="border-b border-on-forest px-1 py-3 text-on-forest no-underline hover:text-on-forest-muted"
              >
                成分から調べる
              </Link>
            </div>
          </div>

          <div className="flex w-full max-w-[440px] min-w-0 flex-[1_1_320px] flex-col">
            <HeroIllustration className="w-[86%] self-end" />
            <div className="relative -mt-[34%] w-full max-w-[340px] rounded-lg bg-paper p-7 text-ink shadow-[0_18px_40px_rgb(0_0_0/0.28)]">
              <div className="flex items-baseline justify-between gap-2 border-b border-line pb-3">
                <p className="font-serif text-lg font-bold">今日の肌</p>
                <p className="text-[13px] text-muted">サンプル</p>
              </div>
              <div className="mt-4 flex items-center gap-4">
                <SampleRadar />
                <ul className="flex flex-col gap-1 text-sm">
                  {SAMPLE_SCORES.map((s) => (
                    <li key={s.label}>
                      {s.label} {s.value}
                    </li>
                  ))}
                </ul>
              </div>
              <p className="mt-3 text-xs text-muted">1＝気にならない 〜 5＝とても気になる</p>
            </div>
          </div>
        </section>
      </div>

      {/* 肌ログでできること */}
      <div className="bg-grid-paper">
        <section className="mx-auto max-w-site px-6 py-24 sm:px-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <h2 className="font-serif text-[28px] font-bold sm:text-[32px]">肌ログでできること</h2>
            <p className="text-sm text-muted">記録する、振り返る、次を選ぶ。</p>
          </div>
          <div className="mt-10 grid grid-cols-[repeat(auto-fit,minmax(260px,1fr))] border-t border-ink">
            {FEATURES.map((f) => (
              <div key={f.no} className="border-b border-line py-7 pr-7">
                <div className="flex items-center justify-between gap-4">
                  <p className="font-serif text-[40px] leading-none text-terracotta-deep">{f.no}</p>
                  <f.Icon className="size-16 shrink-0" />
                </div>
                <h3 className="mt-4 text-lg font-bold">{f.title}</h3>
                <p className="mt-2 text-[15px] text-muted">{f.body}</p>
              </div>
            ))}
          </div>
          <p className="mt-6 text-sm text-muted">肌ログは準備中です。いまは成分データベースを先に公開しています。</p>
        </section>
      </div>

      {/* 成分データベース */}
      <section className="mx-auto flex max-w-site flex-wrap items-center gap-x-14 gap-y-10 px-6 py-24 sm:px-8">
        <div className="max-w-[420px] min-w-0 flex-[1_1_280px] overflow-hidden rounded-lg bg-forest-soft bg-grid-paper">
          <IngredientsIllustration className="w-full" />
        </div>
        <div className="min-w-0 flex-[999_1_420px]">
          <p className="text-[13px] tracking-[0.24em] text-terracotta-deep">INGREDIENTS</p>
          <h2 className="mt-3 font-serif text-[28px] leading-[1.6] font-bold">
            成分データベースは、
            <br />
            記録を読み解く辞書
          </h2>
          <p className="mt-3 text-[15px] text-muted">
            全成分を、表示どおりの原文と、名前をそろえた一覧の両方で。情報源と取得日も載せています。
          </p>
          <form
            action="/ingredients"
            role="search"
            className="mt-8 flex min-w-0 flex-wrap gap-1.5 rounded-md border border-ink bg-surface p-1.5"
          >
            <label htmlFor="top-q" className="sr-only">
              成分名
            </label>
            <input
              id="top-q"
              name="q"
              type="search"
              placeholder="成分名で調べる（例：グリセリン、BG）"
              className="min-w-0 flex-[1_1_240px] border-none bg-transparent px-4 py-3 outline-none"
            />
            <button type="submit" className="cursor-pointer rounded-sm bg-forest px-7 py-3 text-white hover:bg-[#2b4535]">
              検索
            </button>
          </form>
          <p className="mt-4 text-sm">
            <Link href="/products">商品の一覧から探す →</Link>
          </p>
        </div>
      </section>

      {/* プライバシー */}
      <section className="mx-auto max-w-site px-6 pb-24 sm:px-8">
        <div className="flex flex-wrap items-center gap-x-10 gap-y-6 rounded-lg bg-forest-soft px-7 py-9 sm:px-12">
          <PrivateNoteIllustration className="w-[140px] shrink-0" />
          <div className="min-w-0 flex-[999_1_380px]">
            <h2 className="font-serif text-[26px] font-bold">あなたの記録は、あなたのもの</h2>
            <p className="mt-3 text-[15px] text-muted">
              肌の記録と使用履歴は初期設定で非公開です。ほかの人に見えることはありません。いつでも書き出し・削除ができ、退会するとすべて消去されます。
            </p>
          </div>
          <Link
            href="/log"
            className="rounded-md bg-forest px-8 py-3.5 font-bold text-white no-underline hover:bg-[#2b4535] hover:text-white"
          >
            肌ログをはじめる
          </Link>
        </div>
      </section>
    </main>
  );
}
