"use client";

import { PiggyBank } from "lucide-react";
import Link from "next/link";
import { Money } from "@/components/Money";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

export function BalanceCard() {
  const { t } = useI18n();
  const { totalDZD, savingsBalanceDZD } = useStore();

  return (
    <section className="glass rounded-3xl p-5">
      <h2 className="text-sm font-medium text-brand-100/70">{t("home.totalBalance")}</h2>
      <Money
        amount={totalDZD}
        currency="DZD"
        animate
        className="mt-2 text-4xl font-bold text-brand-100"
      />
      {/* The savings pocket is apart from the accounts, so it is not part of the total above. */}
      <div className="mt-3">
        <Link
          href="/savings"
          className="inline-flex items-center gap-2 rounded-lg text-sm text-brand-100/70 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
        >
          <PiggyBank className="size-4" strokeWidth={1.75} aria-hidden />
          <span>{t("home.savings")}</span>
          <Money
            amount={savingsBalanceDZD}
            currency="DZD"
            animate
            className={`font-semibold ${savingsBalanceDZD < 0 ? "text-loss" : "text-brand-100"}`}
          />
        </Link>
      </div>
    </section>
  );
}
