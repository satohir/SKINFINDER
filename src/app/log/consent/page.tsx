import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Loading } from "@/components/Loading";
import { PageHeading } from "@/components/skinlog/ui";
import { safeNext } from "@/lib/auth";
import { firstParam } from "@/lib/format";
import { ConsentForm } from "./ConsentForm";

export const metadata: Metadata = { title: "肌の記録の扱いについて" };

type SearchParams = Promise<Record<string, string | string[] | undefined>>;

const POINTS: { title: string; body: string }[] = [
  {
    title: "記録するもの",
    body: "肌の状態（乾燥・皮脂・毛穴・肌荒れ・赤み・ごわつきの1〜5）、肌質、使った商品と使用期間、使用感、メモ。写真の保存機能は今はありません。",
  },
  {
    title: "メモに書かないでほしいこと",
    body: "病名や通院・治療、処方された薬のことは書かないでください。肌ログは、使った化粧品と肌の感じ方を記録するためのものです。",
  },
  {
    title: "見られるのはあなただけ",
    body: "記録は初期設定で非公開です。ほかの利用者が見ることはできません。サービスの改善のために、個人がわからない形に集計した数値を使うことがあります（メモの内容は使いません）。集計を商品ページなどで商品の評価として表示することはしません。",
  },
  {
    title: "記録はあなたの自己評価です",
    body: "SKIN FINDER は記録を表やグラフにして振り返れるようにするだけで、商品の効果や肌への合う・合わないを医学的に判断するものではありません。肌の病気や症状が気になるときは、医師にご相談ください。",
  },
  {
    title: "保存する場所",
    body: "データは Supabase（米国の会社）のクラウドに保存します。保存先のリージョンと安全管理の方法は、プライバシーポリシーに書いています。",
  },
  {
    title: "書き出し・削除",
    body: "記録はいつでも書き出せます。アカウントを削除すると、記録はすべて削除されます（匿名化して残すことはしません）。",
  },
];

export default function ConsentPage({ searchParams }: { searchParams: SearchParams }) {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-8 px-6 pt-10 pb-24 sm:px-8">
      <PageHeading eyebrow="MY SKIN LOG" title="肌ログの記録の扱いについて" lead="肌ログをはじめる前に、記録の扱いを確認してください。" />

      <p className="rounded-md border border-dashed border-terracotta-deep bg-[#fbeee7] px-4 py-3 text-sm text-terracotta-dark">
        【下書き】この文面は公開前の下書きで、専門家の確認を受けていません。<Link href="/terms">利用規約</Link>・<Link href="/privacy">プライバシーポリシー</Link>も下書きです。
      </p>

      <section className="rounded-lg border border-line bg-surface p-6">
        <dl className="flex flex-col gap-5">
          {POINTS.map((p) => (
            <div key={p.title} className="flex flex-col gap-1">
              <dt className="font-bold">{p.title}</dt>
              <dd className="text-[15px] text-muted">{p.body}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section className="rounded-lg border border-line bg-surface p-6">
        <Suspense fallback={<Loading />}>
          <ConsentBody searchParams={searchParams} />
        </Suspense>
      </section>
    </main>
  );
}

async function ConsentBody({ searchParams }: { searchParams: SearchParams }) {
  const sp = await searchParams;
  return <ConsentForm next={safeNext(firstParam(sp.next))} />;
}
