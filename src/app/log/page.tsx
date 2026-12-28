import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/PageTitle";

export const metadata: Metadata = { title: "肌ログ" };

export default function LogPage() {
  return (
    <main className="mx-auto flex max-w-site flex-col gap-8 px-6 pt-10 pb-24 sm:px-8">
      <PageTitle
        eyebrow="MY SKIN LOG"
        title="肌ログは準備中です"
        lead="使った化粧品と、その日の肌を1〜5で記録する機能を準備しています。先に成分データベースを公開しています。"
        motif="log"
      />
      <ul className="grid max-w-3xl gap-3 border-t border-ink pt-6 text-[15px]">
        <li>・毎日の肌（乾燥・皮脂・毛穴・肌荒れ・赤み・ごわつき）を1〜5でタップして記録</li>
        <li>・使った商品ごとに、使い始めと今の肌・使用感を比べる</li>
        <li>・記録は初期設定で非公開。書き出し・削除ができ、退会するとすべて消去</li>
      </ul>
      <p className="flex flex-wrap gap-6">
        <Link href="/products">商品をさがす →</Link>
        <Link href="/ingredients">成分を調べる →</Link>
      </p>
    </main>
  );
}
