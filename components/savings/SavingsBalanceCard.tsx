"use client";

import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { Money } from "@/components/Money";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface SavingsBalanceCardProps {
  onDeposit: () => void;
  onWithdraw: () => void;
}

export function SavingsBalanceCard({ onDeposit, onWithdraw }: SavingsBalanceCardProps) {
  const { t } = useI18n();
  const { savingsBalanceDZD, savingsMonthDeltaDZD } = useStore();

  return (
    <section className="glass rounded-3xl p-5">
      <h2 className="text-sm font-medium text-brand-100/70">{t("savings.balance")}</h2>
      <Money
        amount={savingsBalanceDZD}
        currency="DZD"
        animate
        className={`mt-2 text-4xl font-bold ${savingsBalanceDZD < 0 ? "text-loss" : "text-brand-100"}`}
      />

      <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-sm text-brand-100/60">
        <Money
          amount={savingsMonthDeltaDZD}
          currency="DZD"
          signed
          animate
          className={`font-semibold ${
            savingsMonthDeltaDZD > 0
              ? "text-gain"
              : savingsMonthDeltaDZD < 0
                ? "text-loss"
                : "text-brand-100/70"
          }`}
        />
        <span>{t("savings.thisMonth")}</span>
      </p>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onDeposit}
          className={`inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-glow ${focusRing}`}
        >
          <ArrowDownToLine className="size-4" strokeWidth={2} aria-hidden />
          {t("savings.deposit")}
        </button>
        <button
          type="button"
          onClick={onWithdraw}
          disabled={savingsBalanceDZD <= 0}
          className={`inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/10 px-4 py-2.5 text-sm font-semibold text-brand-100 transition-opacity disabled:opacity-40 ${focusRing}`}
        >
          <ArrowUpFromLine className="size-4" strokeWidth={2} aria-hidden />
          {t("savings.withdraw")}
        </button>
      </div>
    </section>
  );
}
