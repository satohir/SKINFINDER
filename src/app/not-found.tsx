import Link from "next/link";
import { EmptyDishIllustration } from "@/components/illustrations/SmallIllustrations";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-site flex-wrap items-center gap-x-14 gap-y-8 px-6 py-20 sm:px-8">
      <div className="flex min-w-0 flex-[999_1_420px] flex-col gap-4">
        <h1 className="font-serif text-[28px] font-bold">ページが見つかりません</h1>
        <p className="text-muted">URLが変わったか、まだ公開されていないページです。</p>
        <p className="flex gap-6">
          <Link href="/">トップへ</Link>
          <Link href="/products">商品をさがす</Link>
        </p>
      </div>
      <EmptyDishIllustration className="w-full max-w-[300px] flex-[1_1_220px]" />
    </main>
  );
}
