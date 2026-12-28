"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/log", label: "肌ログ" },
  { href: "/products", label: "商品をさがす" },
  { href: "/ingredients", label: "成分を調べる" },
];

/** ナビの見た目。current を渡すと、いま開いているページに下線が付く */
export function NavList({ current }: { current?: string }) {
  return (
    <nav aria-label="メイン" className="flex flex-grow flex-wrap gap-x-8 gap-y-1 text-sm">
      {ITEMS.map((item) => {
        const active = current !== undefined && (current === item.href || current.startsWith(`${item.href}/`));
        return (
          <Link
            key={item.href}
            href={item.href}
            aria-current={active ? "page" : undefined}
            className={`border-b-2 py-2.5 text-on-forest no-underline hover:text-on-forest ${
              active ? "border-terracotta" : "border-transparent hover:border-forest-line"
            }`}
          >
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}

/** URL を読むので、呼び出し側で <Suspense fallback={<NavList />}> に包む */
export function NavLinks() {
  return <NavList current={usePathname()} />;
}
