"use client";

import { Download, Upload } from "lucide-react";
import { useCallback, useRef, useState, type ChangeEvent } from "react";
import { formatDateTime, fillTemplate } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { parseBackup, type ParsedBackup } from "@/lib/storage";
import { useStore } from "@/lib/store";
import { ImportSheet } from "./ImportSheet";
import { useBackupExport } from "./useBackupExport";

const MAX_FILE_BYTES = 5 * 1024 * 1024;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";
const actionClass = `flex items-center justify-center gap-2 rounded-2xl border border-white/10 bg-white/10 px-3 py-3 text-sm font-semibold text-brand-100 ${focusRing}`;

type Notice = { kind: "success" | "error"; text: string };

export function BackupCard() {
  const { t, language } = useI18n();
  const { data } = useStore();
  const exportBackup = useBackupExport();
  const fileInput = useRef<HTMLInputElement>(null);

  const [notice, setNotice] = useState<Notice | null>(null);
  const [pending, setPending] = useState<ParsedBackup | null>(null);
  const [sheetOpen, setSheetOpen] = useState(false);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  const lastBackupAt = data.settings.lastBackupAt;

  function handleExport() {
    exportBackup();
    setNotice({ kind: "success", text: t("settings.backup.exported") });
  }

  async function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target;
    const file = input.files?.[0];
    // Reset, so choosing the same file again still fires a change.
    input.value = "";
    if (!file) return;

    if (file.size > MAX_FILE_BYTES) {
      setNotice({ kind: "error", text: t("settings.backup.errors.tooLarge") });
      return;
    }

    let text: string;
    try {
      text = await file.text();
    } catch {
      setNotice({ kind: "error", text: t("settings.backup.errors.read") });
      return;
    }

    const backup = parseBackup(text);
    if (!backup) {
      setNotice({ kind: "error", text: t("settings.backup.errors.invalid") });
      return;
    }

    setNotice(null);
    setPending(backup);
    setSheetOpen(true);
  }

  return (
    <>
      <section className="glass rounded-3xl p-4">
        <h2 className="text-sm font-medium text-brand-100/70">{t("settings.backup.title")}</h2>
        <p className="mt-2 text-xs text-brand-100/55">{t("settings.backup.hint")}</p>

        <p className="mt-3 text-sm text-brand-100">
          {lastBackupAt
            ? fillTemplate(t("settings.backup.last"), { date: formatDateTime(lastBackupAt, language) })
            : t("settings.backup.never")}
        </p>

        <div className="mt-3 grid grid-cols-2 gap-2">
          <button type="button" onClick={handleExport} className={actionClass}>
            <Download className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
            {t("settings.backup.export")}
          </button>
          <button type="button" onClick={() => fileInput.current?.click()} className={actionClass}>
            <Upload className="size-4 shrink-0" strokeWidth={1.75} aria-hidden />
            {t("settings.backup.import")}
          </button>
        </div>

        <input
          ref={fileInput}
          type="file"
          accept=".json,application/json"
          onChange={handleFile}
          aria-label={t("settings.backup.fileInput")}
          className="hidden"
        />

        {notice && (
          <p
            role={notice.kind === "error" ? "alert" : "status"}
            className={`mt-3 text-sm ${notice.kind === "error" ? "text-loss" : "text-gain"}`}
          >
            {notice.text}
          </p>
        )}
      </section>

      {/* Outside the glass card: backdrop-filter would break position: fixed. */}
      <ImportSheet
        open={sheetOpen}
        backup={pending}
        onClose={closeSheet}
        onImported={() => setNotice({ kind: "success", text: t("settings.backup.importDone") })}
      />
    </>
  );
}
