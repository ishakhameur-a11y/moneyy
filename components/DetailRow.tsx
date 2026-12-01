import type { ReactNode } from "react";

/** One label / value line inside a <dl>. */
export function DetailRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="flex items-start justify-between gap-4 py-3">
      <dt className="shrink-0 text-sm text-brand-100/60">{label}</dt>
      <dd className="min-w-0 break-words text-end text-sm font-medium text-brand-100">{children}</dd>
    </div>
  );
}
