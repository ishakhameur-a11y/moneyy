"use client";

import { Trash2, X } from "lucide-react";
import { useState } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { ConfirmDeleteBlock } from "@/components/ConfirmDeleteBlock";
import { DetailRow } from "@/components/DetailRow";
import { Money } from "@/components/Money";
import { round2, toDZD } from "@/lib/calc";
import { fillTemplate, formatDateTime, formatMoney } from "@/lib/format";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import type { Transaction } from "@/lib/types";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface TransactionDetailsSheetProps {
  /** The transaction to show; null = closed. */
  transaction: Transaction | null;
  onClose: () => void;
}

export function TransactionDetailsSheet({ transaction, onClose }: TransactionDetailsSheetProps) {
  const { t } = useI18n();

  return (
    <BottomSheet open={transaction !== null} onClose={onClose} label={t("details.title")}>
      {transaction && <Details tx={transaction} onClose={onClose} />}
    </BottomSheet>
  );
}

function Details({ tx, onClose }: { tx: Transaction; onClose: () => void }) {
  const { t, language } = useI18n();
  const { data, deleteTransaction } = useStore();
  const [confirming, setConfirming] = useState(false);

  const account = data.accounts.find((item) => item.id === tx.accountId);
  const category =
    tx.type === "expense" && tx.categoryId !== null
      ? data.categories.find((item) => item.id === tx.categoryId)
      : undefined;

  // A salary that was split between the account and the savings.
  const split =
    account && tx.savingsShare > 0
      ? {
          toAccount: round2(tx.amount - tx.savingsShare),
          toSavingsDZD:
            data.savings.find((entry) => entry.txId === tx.id)?.amountDZD ??
            round2(toDZD(tx.savingsShare, account.currency, data.settings.usdRate)),
        }
      : null;

  const deleteHints = [
    t("details.deleteHint"),
    ...(split
      ? [
          fillTemplate(t("details.deleteSavings"), {
            amount: formatMoney(split.toSavingsDZD, "DZD", language),
          }),
        ]
      : []),
  ];

  function handleDelete() {
    deleteTransaction(tx.id);
    onClose();
  }

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-brand-100">{t("details.title")}</h2>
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
        <DetailRow label={t("details.date")}>{formatDateTime(tx.date, language)}</DetailRow>
        {account && (
          <DetailRow label={t("details.account")}>{accountName(account, t)}</DetailRow>
        )}
        {tx.type === "expense" && (
          <DetailRow label={t("details.category")}>
            {category ? category.name : t("categories.uncategorized")}
          </DetailRow>
        )}
        <DetailRow label={t("details.note")}>{tx.note || t("details.noNote")}</DetailRow>
        {account && (
          <DetailRow label={t("details.amount")}>
            <Money
              amount={tx.type === "income" ? tx.amount : -tx.amount}
              currency={account.currency}
              signed
              className="text-base font-semibold"
            />
          </DetailRow>
        )}
        {account && split && (
          <>
            <DetailRow label={t("details.toAccount")}>
              <Money amount={split.toAccount} currency={account.currency} className="text-base font-semibold" />
            </DetailRow>
            <DetailRow label={t("details.toSavings")}>
              <Money amount={split.toSavingsDZD} currency="DZD" className="text-base font-semibold" />
            </DetailRow>
          </>
        )}
      </dl>

      {confirming ? (
        <ConfirmDeleteBlock
          title={t("details.deleteConfirm")}
          hints={deleteHints}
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
          {t("details.delete")}
        </button>
      )}
    </div>
  );
}
