"use client";

import { X } from "lucide-react";
import { useI18n } from "@/lib/i18n/provider";

/** Title + close button at the top of a bottom sheet. */
export function SheetHeader({ title, onClose }: { title: string; onClose: () => void }) {
  const { t } = useI18n();

  return (
    <div className="flex items-center justify-between gap-3">
      <h2 className="min-w-0 text-lg font-semibold text-brand-100">{title}</h2>
      <button
        type="button"
        onClick={onClose}
        aria-label={t("common.close")}
        className="grid size-9 shrink-0 place-items-center rounded-full bg-white/10 text-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
      >
        <X className="size-5" strokeWidth={1.75} aria-hidden />
      </button>
    </div>
  );
}
