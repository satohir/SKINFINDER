import { PageMotif, type PageMotifKind } from "./illustrations/SmallIllustrations";

export function PageTitle({
  eyebrow,
  title,
  lead,
  motif,
}: {
  eyebrow?: string;
  title: string;
  lead?: string;
  /** 見出しの右に出す小さなイラスト（スマホでは出さない） */
  motif?: PageMotifKind;
}) {
  return (
    <div className="flex items-end justify-between gap-8">
      <div className="flex min-w-0 flex-col gap-2">
        {eyebrow ? <p className="text-[13px] tracking-[0.24em] text-terracotta-deep">{eyebrow}</p> : null}
        <h1 className="font-serif text-[30px] font-bold leading-snug tracking-[0.04em]">{title}</h1>
        {lead ? <p className="max-w-2xl text-[15px] text-muted">{lead}</p> : null}
      </div>
      {motif ? <PageMotif kind={motif} className="hidden w-[200px] shrink-0 sm:block" /> : null}
    </div>
  );
}
