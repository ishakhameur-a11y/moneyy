"use client";

import { useRef } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { DetailRow } from "@/components/DetailRow";
import { formatDateTime } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import type { ParsedBackup } from "@/lib/storage";
import { useStore } from "@/lib/store";
import { SheetHeader } from "./SheetHeader";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface ImportSheetProps {
  open: boolean;
  /** The file that was read and checked (kept while the sheet slides away). */
  backup: ParsedBackup | null;
  onClose: () => void;
  onImported: () => void;
}

export function ImportSheet({ open, backup, onClose, onImported }: ImportSheetProps) {
  const { t } = useI18n();

  return (
    <BottomSheet open={open} onClose={onClose} label={t("settings.backup.importTitle")}>
      {backup && <ImportForm backup={backup} onClose={onClose} onImported={onImported} />}
    </BottomSheet>
  );
}

function ImportForm({
  backup,
  onClose,
  onImported,
}: {
  backup: ParsedBackup;
  onClose: () => void;
  onImported: () => void;
}) {
  const { t, language } = useI18n();
  const { replaceAllData } = useStore();
  const done = useRef(false);
  const { data } = backup;

  function handleConfirm() {
    if (done.current) return;
    done.current = true;
    replaceAllData(data);
    onImported();
    onClose();
  }

  return (
    <div className="space-y-5">
      <SheetHeader title={t("settings.backup.importTitle")} onClose={onClose} />

      <p role="alert" className="rounded-2xl border border-loss/30 bg-loss/10 p-4 text-sm text-brand-100">
        {t("settings.backup.importWarn")}
      </p>

      <div>
        <h3 className="text-sm font-medium text-brand-100/70">{t("settings.backup.summary")}</h3>
        <dl className="mt-1 divide-y divide-white/10">
          <DetailRow label={t("settings.backup.accounts")}>{data.accounts.length}</DetailRow>
          <DetailRow label={t("settings.backup.transactions")}>{data.transactions.length}</DetailRow>
          <DetailRow label={t("settings.backup.categories")}>{data.categories.length}</DetailRow>
          <DetailRow label={t("settings.backup.savings")}>{data.savings.length}</DetailRow>
          <DetailRow label={t("settings.backup.fileDate")}>
            {backup.exportedAt ? formatDateTime(backup.exportedAt, language) : t("settings.backup.unknownDate")}
          </DetailRow>
        </dl>
      </div>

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
          onClick={handleConfirm}
          className={`rounded-2xl bg-loss py-3 text-sm font-semibold text-canvas ${focusRing}`}
        >
          {t("settings.backup.confirmImport")}
        </button>
      </div>
    </div>
  );
}
