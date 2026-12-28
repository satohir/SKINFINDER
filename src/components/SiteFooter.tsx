export function SiteFooter() {
  return (
    <footer className="bg-forest text-on-forest-muted">
      <div className="mx-auto flex max-w-site flex-col gap-1.5 px-6 py-12 text-xs sm:px-8">
        <p className="mb-2 font-serif text-lg font-bold tracking-[0.12em] text-on-forest">SKIN FINDER</p>
        <p>当サイトはアフィリエイト広告を利用しています。広告の有無で検索結果の並び順は変わりません。</p>
        <p>成分の説明は、配合の目的や一般的な性質を紹介するもので、効果・効能を保証するものではありません。</p>
        <p>肌ログの記録はご本人の自己評価で、商品の効果を示すものではありません。記録は初期設定で非公開です。</p>
      </div>
    </footer>
  );
}
