import Link from "next/link";
import type { ReactNode } from "react";
import { MEMO_HEALTH_NOTE } from "@/lib/skinlog/constants";

export const inputClass =
  "w-full rounded-md border border-line-strong bg-surface px-4 py-3 text-base text-ink placeholder:text-[#8a8f87] focus:border-forest";

export function Card({ title, aside, children, className = "" }: { title?: ReactNode; aside?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`rounded-lg border border-line bg-surface p-6 ${className}`}>
      {title || aside ? (
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          {title ? <h2 className="text-lg font-bold">{title}</h2> : <span />}
          {aside ? <div className="text-sm text-muted">{aside}</div> : null}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  optional,
  children,
}: {
  label: string;
  htmlFor: string;
  hint?: string;
  optional?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium">
        {label}
        {optional ? <span className="ml-1 font-normal text-muted">（任意）</span> : null}
      </label>
      {children}
      {hint ? <p className="text-[13px] text-muted">{hint}</p> : null}
    </div>
  );
}

export function BackLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="text-sm no-underline">
      ← {children}
    </Link>
  );
}

export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="status" className="rounded-md border border-forest bg-forest-soft px-4 py-3 text-[15px] text-forest">
      {children}
    </p>
  );
}

export function PrimaryLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className="inline-flex min-h-12 items-center rounded-md bg-forest px-6 py-3 font-bold text-white no-underline hover:bg-[#2b4535] hover:text-white"
    >
      {children}
    </Link>
  );
}

export function PageHeading({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: ReactNode }) {
  return (
    <div className="flex flex-col gap-1">
      {eyebrow ? <p className="text-[13px] tracking-[0.24em] text-terracotta-deep">{eyebrow}</p> : null}
      <h1 className="font-serif text-[30px] font-bold leading-snug tracking-[0.04em]">{title}</h1>
      {lead ? <div className="text-[15px] text-muted">{lead}</div> : null}
    </div>
  );
}

/** 自由記入欄のそばに出す「病名や通院・処方のことは書かない」案内 */
export function MemoHealthNote({ className = "" }: { className?: string }) {
  return (
    <p className={`text-[13px] text-terracotta-dark ${className}`}>
      <span aria-hidden="true">※ </span>
      {MEMO_HEALTH_NOTE}
    </p>
  );
}
