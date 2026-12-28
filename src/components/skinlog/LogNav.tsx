import Link from "next/link";

const ITEMS = [
  { href: "/log", label: "マイページ" },
  { href: "/log/record", label: "今日の肌を記録" },
  { href: "/log/histories", label: "使用履歴" },
  { href: "/log/products/new", label: "商品を追加" },
  { href: "/log/settings", label: "設定" },
];

/** 肌ログの中の移動（ログイン後のページの上に出す） */
export function LogNav({ current }: { current: string }) {
  return (
    <nav aria-label="肌ログ" className="border-b border-line bg-surface">
      <ul className="mx-auto flex max-w-site flex-wrap gap-x-6 gap-y-1 px-6 text-sm sm:px-8">
        {ITEMS.map((item) => {
          const active = item.href === current;
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={`inline-block border-b-2 py-3 text-ink no-underline hover:text-forest ${
                  active ? "border-terracotta-deep font-bold" : "border-transparent"
                }`}
              >
                {item.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
