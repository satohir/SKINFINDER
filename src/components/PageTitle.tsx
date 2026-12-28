export function PageTitle({ eyebrow, title, lead }: { eyebrow?: string; title: string; lead?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {eyebrow ? <p className="text-[13px] tracking-[0.24em] text-terracotta-deep">{eyebrow}</p> : null}
      <h1 className="font-serif text-[30px] font-bold leading-snug tracking-[0.04em]">{title}</h1>
      {lead ? <p className="max-w-2xl text-[15px] text-muted">{lead}</p> : null}
    </div>
  );
}
