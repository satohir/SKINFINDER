import Link from "next/link";

const LINKS = [
  { href: "/terms", label: "利用規約" },
  { href: "/privacy", label: "プライバシーポリシー" },
  { href: "/ads", label: "広告の表示について" },
  { href: "/takedown", label: "掲載情報の削除・訂正のご依頼" },
];

export function SiteFooter() {
  return (
    <footer className="bg-forest text-on-forest-muted">
      <div className="mx-auto flex max-w-site flex-col gap-1.5 px-6 py-12 text-xs sm:px-8">
        <p className="mb-2 font-serif text-lg font-bold tracking-[0.12em] text-on-forest">SKIN FINDER</p>
        <p>
          <span className="mr-1.5 rounded-sm border border-on-forest-muted px-1 font-bold">PR</span>
          当サイトはアフィリエイト広告を利用しています。広告の有無や報酬の額で、検索結果などの並び順は変わりません。
        </p>
        <p>成分の説明は、配合の目的や一般的な性質を紹介するもので、効果・効能を保証するものではありません。</p>
        <p>肌ログの記録はご本人の自己評価で、商品の効果を示すものではありません。記録は初期設定で非公開です。</p>
        <p>
          掲載している商品名・ブランド名は各社の商標または登録商標です。当サイトは各メーカー・ブランドと提携しておらず、各社が認めたものではありません。
        </p>
        <nav aria-label="サイトについて" className="mt-4">
          <ul className="flex flex-wrap gap-x-5 gap-y-2">
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-on-forest underline-offset-2 hover:text-on-forest">
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </footer>
  );
}
