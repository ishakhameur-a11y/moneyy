"use client";

import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import { Money } from "@/components/Money";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import type { Account, Category, Transaction } from "@/lib/types";

interface TransactionRowProps {
  tx: Transaction;
  account: Account;
  /** The expense's category, if it has one. */
  category: Category | undefined;
  onSelect: () => void;
}

export function TransactionRow({ tx, account, category, onSelect }: TransactionRowProps) {
  const { t } = useI18n();
  const isIncome = tx.type === "income";

  return (
    <li>
      <button
        type="button"
        onClick={onSelect}
        className="flex w-full items-center gap-3 rounded-2xl py-3 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
      >
        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/5">
          {isIncome ? (
            <ArrowDownLeft className="size-5 text-gain" strokeWidth={1.75} aria-hidden />
          ) : (
            <ArrowUpRight className="size-5 text-loss" strokeWidth={1.75} aria-hidden />
          )}
        </span>

        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-medium text-brand-100">
            {tx.note || t(`tx.${tx.type}`)}
          </span>
          <span className="mt-0.5 flex items-center gap-2 text-xs text-brand-100/55">
            <span className="shrink-0">{accountName(account, t)}</span>
            {category && (
              <>
                <span aria-hidden className="size-1 shrink-0 rounded-full bg-brand-100/30" />
                <span className="truncate">{category.name}</span>
              </>
            )}
          </span>
        </span>

        <Money
          amount={isIncome ? tx.amount : -tx.amount}
          currency={account.currency}
          signed
          className="shrink-0 text-sm font-semibold text-brand-100"
        />
      </button>
    </li>
  );
}
