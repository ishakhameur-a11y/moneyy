"use client";

import { useI18n } from "@/lib/i18n/provider";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface ConfirmDeleteBlockProps {
  title: string;
  /** Short explanations of what the deletion does. */
  hints: readonly string[];
  onCancel: () => void;
  onConfirm: () => void;
}

/** The "are you sure?" step shown inside a sheet before something is deleted. */
export function ConfirmDeleteBlock({ title, hints, onCancel, onConfirm }: ConfirmDeleteBlockProps) {
  const { t } = useI18n();

  return (
    <div className="rounded-2xl border border-loss/30 bg-loss/10 p-4">
      <p className="text-sm font-semibold text-brand-100">{title}</p>
      {hints.map((hint) => (
        <p key={hint} className="mt-1 text-sm text-brand-100/70">
          {hint}
        </p>
      ))}
      <div className="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onCancel}
          className={`rounded-xl bg-white/10 py-3 text-sm font-medium text-brand-100 ${focusRing}`}
        >
          {t("common.cancel")}
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`rounded-xl bg-loss py-3 text-sm font-semibold text-canvas ${focusRing}`}
        >
          {t("common.confirmDelete")}
        </button>
      </div>
    </div>
  );
}
