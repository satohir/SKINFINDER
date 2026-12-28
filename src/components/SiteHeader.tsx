import Link from "next/link";
import { Suspense } from "react";
import { NavLinks, NavList } from "./NavLinks";

export function SiteHeader() {
  return (
    <header className="bg-forest text-on-forest">
      <div className="mx-auto flex max-w-site flex-wrap items-center gap-x-10 gap-y-4 border-b border-forest-line px-6 py-5 sm:px-8">
        <Link
          href="/"
          className="font-serif text-[22px] font-bold tracking-[0.12em] text-on-forest no-underline hover:text-on-forest"
        >
          SKIN FINDER
        </Link>
        <Suspense fallback={<NavList />}>
          <NavLinks />
        </Suspense>
        <Link
          href="/log"
          className="rounded-md bg-terracotta px-5 py-2.5 text-sm font-medium text-ink no-underline hover:bg-[#e89a78] hover:text-ink"
        >
          肌ログをはじめる
        </Link>
      </div>
    </header>
  );
}
