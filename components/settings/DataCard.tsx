"use client";

import { Trash2 } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import { SheetHeader } from "./SheetHeader";
import { useBackupExport } from "./useBackupExport";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

export function DataCard() {
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const [erased, setErased] = useState(false);
  const close = useCallback(() => setOpen(false), []);

  return (
    <>
      <section className="glass rounded-3xl p-4">
        <h2 className="text-sm font-medium text-brand-100/70">{t("settings.data.title")}</h2>
        <button
          type="button"
          onClick={() => {
            setErased(false);
            setOpen(true);
          }}
          className={`mt-3 flex w-full items-center justify-center gap-2 rounded-2xl border border-loss/40 py-3 text-sm font-semibold text-loss ${focusRing}`}
        >
          <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
          {t("settings.data.reset")}
        </button>
        {erased && (
          <p role="status" className="mt-3 text-sm text-gain">
            {t("settings.data.resetDone")}
          </p>
        )}
      </section>

      {/* Outside the glass card: backdrop-filter would break position: fixed. */}
      <BottomSheet open={open} onClose={close} label={t("settings.data.resetTitle")}>
        <ResetForm onClose={close} onErased={() => setErased(true)} />
      </BottomSheet>
    </>
  );
}

function ResetForm({ onClose, onErased }: { onClose: () => void; onErased: () => void }) {
  const { t } = useI18n();
  const { resetAllData } = useStore();
  const exportBackup = useBackupExport();
  const done = useRef(false);

  function handleErase() {
    if (done.current) return;
    done.current = true;
    // The language lives under its own key, so it stays.
    resetAllData();
    onErased();
    onClose();
  }

  return (
    <div className="space-y-5">
      <SheetHeader title={t("settings.data.resetTitle")} onClose={onClose} />

      <div className="rounded-2xl border border-loss/30 bg-loss/10 p-4">
        <p role="alert" className="text-sm font-semibold text-brand-100">
          {t("settings.data.resetWarn")}
        </p>
        <p className="mt-2 text-sm text-brand-100/70">{t("settings.data.resetSuggest")}</p>
      </div>

      <button
        type="button"
        onClick={exportBackup}
        className={`w-full rounded-2xl bg-brand-500 py-3.5 text-base font-semibold text-white shadow-glow ${focusRing}`}
      >
        {t("settings.data.exportNow")}
      </button>

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={onClose}
          className={`rounded-2xl bg-white/10 py-3 text-sm font-medium text-brand-100 ${focusRing}`}
        >
          {t("common.cancel")}
        </button>
        <button
          type="button"
          onClick={handleErase}
          className={`rounded-2xl bg-loss py-3 text-sm font-semibold text-canvas ${focusRing}`}
        >
          {t("settings.data.confirmReset")}
        </button>
      </div>
    </div>
  );
}
