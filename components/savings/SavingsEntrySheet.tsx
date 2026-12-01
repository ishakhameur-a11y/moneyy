"use client";

import { Trash2, X } from "lucide-react";
import { useState } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { ConfirmDeleteBlock } from "@/components/ConfirmDeleteBlock";
import { DetailRow } from "@/components/DetailRow";
import { Money } from "@/components/Money";
import { formatDateTime } from "@/lib/format";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import type { SavingsEntry } from "@/lib/types";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface SavingsEntrySheetProps {
  /** The movement to show; null = closed. */
  entry: SavingsEntry | null;
  onClose: () => void;
}

export function SavingsEntrySheet({ entry, onClose }: SavingsEntrySheetProps) {
  const { t } = useI18n();

  return (
    <BottomSheet open={entry !== null} onClose={onClose} label={t("savings.details.title")}>
      {entry && <Details entry={entry} onClose={onClose} />}
    </BottomSheet>
  );
}

function Details({ entry, onClose }: { entry: SavingsEntry; onClose: () => void }) {
  const { t, language } = useI18n();
  const { data, deleteSavingsEntry } = useStore();
  const [confirming, setConfirming] = useState(false);

  const account = entry.accountId ? data.accounts.find((item) => item.id === entry.accountId) : undefined;
  // A split salary can't be deleted on its own: it goes with its salary.
  const deletable = entry.kind !== "salary_split";

  function handleDelete() {
    deleteSavingsEntry(entry.id);
    onClose();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-brand-100">{t("savings.details.title")}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className={`grid size-9 place-items-center rounded-full bg-white/10 text-brand-100 ${focusRing}`}
        >
          <X className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <dl className="divide-y divide-white/5">
        <DetailRow label={t("savings.details.type")}>{t(`savings.kind.${entry.kind}`)}</DetailRow>
        <DetailRow label={t("savings.details.date")}>{formatDateTime(entry.date, language)}</DetailRow>
        {account && (
          <DetailRow label={t("savings.details.account")}>{accountName(account, t)}</DetailRow>
        )}
        <DetailRow label={t("savings.details.note")}>
          {entry.note || t("savings.details.noNote")}
        </DetailRow>
        <DetailRow label={t("savings.details.amount")}>
          <Money
            amount={entry.kind === "withdraw" ? -entry.amountDZD : entry.amountDZD}
            currency="DZD"
            signed
            className="text-base font-semibold"
          />
        </DetailRow>
      </dl>

      {!deletable && <p className="text-sm text-brand-100/60">{t("savings.details.splitHint")}</p>}

      {deletable &&
        (confirming ? (
          <ConfirmDeleteBlock
            title={t("savings.details.deleteConfirm")}
            hints={[
              entry.kind === "deposit"
                ? t("savings.details.deleteHintDeposit")
                : t("savings.details.deleteHintWithdraw"),
            ]}
            onCancel={() => setConfirming(false)}
            onConfirm={handleDelete}
          />
        ) : (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-loss/30 py-3 text-sm font-medium text-loss ${focusRing}`}
          >
            <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
            {t("savings.details.delete")}
          </button>
        ))}
    </div>
  );
}
