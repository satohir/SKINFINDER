import { VERIFICATION_LABEL } from "@/lib/format";
import type { VerificationStatus } from "@/lib/types";

export function VerificationBadge({ status }: { status: VerificationStatus | null }) {
  if (!status) return null;
  const verified = status === "verified";
  return (
    <span
      className={`inline-block rounded-sm border px-2 py-0.5 text-xs leading-5 ${
        verified ? "border-forest bg-forest-soft text-forest" : "border-line-strong text-muted"
      }`}
    >
      {VERIFICATION_LABEL[status]}
    </span>
  );
}
