import type { ReactNode } from "react";
import { LEGAL, missingLegalValues } from "@/lib/operator";

/** 差し込み項目。値がなければ「［未設定：…］」を目立つ形で出す */
export function Fill({ value, label }: { value: string | null | undefined; label: string }) {
  if (value) return <>{value}</>;
  return (
    <mark className="rounded-sm bg-[#fbeee7] px-1 font-bold text-terracotta-dark" title="公開前に .env.local で設定してください">
      ［未設定：{label}］
    </mark>
  );
}

/** 規約類のページの上に出す「下書き」の帯と、未設定の差し込み項目の一覧 */
export function DraftNotice() {
  const missing = missingLegalValues();
  if (!LEGAL.isDraft && missing.length === 0) return null;
  return (
    <div role="note" className="flex flex-col gap-1 rounded-md border border-dashed border-terracotta-deep bg-[#fbeee7] px-4 py-3 text-sm text-terracotta-dark">
      {LEGAL.isDraft ? (
        <p>【下書き・専門家未確認】この文書は公開前の下書きです。弁護士などの専門家の確認を受けておらず、正式な文面ではありません。</p>
      ) : null}
      {missing.length ? <p>未設定の項目：{missing.join("、")}</p> : null}
    </div>
  );
}

/** 規約類のページの枠 */
export function LegalPage({
  title,
  lead,
  updated,
  children,
}: {
  title: string;
  lead?: ReactNode;
  updated?: ReactNode;
  children: ReactNode;
}) {
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-6 px-6 pt-10 pb-24 sm:px-8">
      <div className="flex flex-col gap-2">
        <h1 className="font-serif text-[28px] font-bold leading-snug tracking-[0.04em]">{title}</h1>
        {lead ? <p className="text-[15px] text-muted">{lead}</p> : null}
        {updated ? <p className="text-sm text-muted">{updated}</p> : null}
      </div>
      <DraftNotice />
      <div className="flex flex-col gap-8 rounded-lg border border-line bg-surface p-6 text-[15px] leading-relaxed sm:p-8">
        {children}
      </div>
    </main>
  );
}

export function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-3">
      <h2 className="font-serif text-lg font-bold">{title}</h2>
      {children}
    </section>
  );
}

export function List({ items }: { items: ReactNode[] }) {
  return (
    <ul className="flex list-disc flex-col gap-1.5 pl-5">
      {items.map((item, i) => (
        <li key={i}>{item}</li>
      ))}
    </ul>
  );
}
