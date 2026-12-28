export function Loading({ label = "読み込んでいます…" }: { label?: string }) {
  return (
    <p role="status" className="py-10 text-sm text-muted">
      {label}
    </p>
  );
}
