"use client";

import { useCallback } from "react";
import { formatFileDate } from "@/lib/format";
import { serializeBackup } from "@/lib/storage";
import { useStore } from "@/lib/store";

/** Downloads the backup file (money-backup-YYYY-MM-DD.json), then records the date of the backup. */
export function useBackupExport(): () => void {
  const { data, markBackupDone } = useStore();

  return useCallback(() => {
    const now = new Date();
    const blob = new Blob([serializeBackup(data, now)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `money-backup-${formatFileDate(now)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    markBackupDone();
  }, [data, markBackupDone]);
}
