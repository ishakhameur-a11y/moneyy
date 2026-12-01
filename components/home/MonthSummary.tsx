"use client";

import { motion, useReducedMotion } from "framer-motion";
import { Money } from "@/components/Money";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

export function MonthSummary() {
  const { t } = useI18n();
  const { ready, monthIncomeDZD, monthExpenseDZD } = useStore();
  const reduceMotion = useReducedMotion();

  // Share of the month's income that was spent: 0 without income, never above 100.
  const share =
    monthIncomeDZD > 0 ? Math.min(100, (monthExpenseDZD / monthIncomeDZD) * 100) : 0;

  return (
    <section className="glass rounded-3xl p-5">
      <h2 className="text-sm font-medium text-brand-100/70">{t("home.thisMonth")}</h2>

      <div className="mt-4 grid grid-cols-2 gap-4">
        <div>
          <p className="text-xs text-brand-100/60">{t("tx.income")}</p>
          <Money
            amount={monthIncomeDZD}
            currency="DZD"
            animate
            className="mt-1 text-lg font-semibold text-gain"
          />
        </div>
        <div>
          <p className="text-xs text-brand-100/60">{t("tx.expense")}</p>
          <Money
            amount={monthExpenseDZD}
            currency="DZD"
            animate
            className="mt-1 text-lg font-semibold text-loss"
          />
        </div>
      </div>

      {/* The fill is a block inside the track, so it starts at the inline-start edge:
          right in Arabic, left in English. */}
      <div
        role="progressbar"
        aria-label={t("home.expenseShare")}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(share)}
        className="mt-4 h-2 rounded-full bg-white/10"
      >
        <motion.div
          className="h-full rounded-full bg-brand-400 shadow-glow"
          initial={{ width: "0%" }}
          animate={{ width: ready ? `${share}%` : "0%" }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.8, ease: "easeOut" }}
        />
      </div>
    </section>
  );
}
