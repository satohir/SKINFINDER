import Link from "next/link";

export default function NotFound() {
  return (
    <main className="mx-auto flex max-w-site flex-col gap-4 px-6 py-24 sm:px-8">
      <h1 className="font-serif text-[28px] font-bold">ページが見つかりません</h1>
      <p className="text-muted">URLが変わったか、まだ公開されていないページです。</p>
      <p className="flex gap-6">
        <Link href="/">トップへ</Link>
        <Link href="/products">商品をさがす</Link>
      </p>
    </main>
  );
}
