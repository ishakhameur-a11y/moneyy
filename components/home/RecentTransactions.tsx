"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDownLeft, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { Money } from "@/components/Money";
import { formatDate } from "@/lib/format";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

const RECENT_COUNT = 5;

export function RecentTransactions() {
  const { t, language } = useI18n();
  const { ready, data } = useStore();
  const reduceMotion = useReducedMotion();

  const recent = data.transactions.slice(0, RECENT_COUNT);
  const accounts = new Map(data.accounts.map((account) => [account.id, account]));
  const categories = new Map(data.categories.map((category) => [category.id, category]));

  return (
    <section className="glass rounded-3xl p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-brand-100/70">{t("home.recent")}</h2>
        <Link
          href="/expenses"
          className="rounded-md text-sm font-medium text-brand-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
        >
          {t("home.viewAll")}
        </Link>
      </div>

      {ready && recent.length === 0 && (
        <p className="mt-6 mb-2 text-center text-sm text-brand-100/60">{t("home.empty")}</p>
      )}

      {/* Mounted once the data is read, so only transactions added later animate in. */}
      {ready && (
        <ul className="mt-2 divide-y divide-white/5">
          <AnimatePresence initial={false}>
            {recent.map((tx) => {
              const account = accounts.get(tx.accountId);
              if (!account) return null;
              const isIncome = tx.type === "income";
              const category = !isIncome && tx.categoryId !== null ? categories.get(tx.categoryId) : undefined;

              return (
                <motion.li
                  key={tx.id}
                  initial={reduceMotion ? false : { opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
                  className="flex items-center gap-3 py-3"
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/5">
                    {isIncome ? (
                      <ArrowDownLeft className="size-5 text-gain" strokeWidth={1.75} aria-hidden />
                    ) : (
                      <ArrowUpRight className="size-5 text-loss" strokeWidth={1.75} aria-hidden />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-brand-100">
                      {tx.note || category?.name || t(`tx.${tx.type}`)}
                    </p>
                    <p className="mt-0.5 flex items-center gap-2 text-xs text-brand-100/55">
                      <span>{accountName(account, t)}</span>
                      <span aria-hidden className="size-1 rounded-full bg-brand-100/30" />
                      <span>{formatDate(tx.date, language)}</span>
                    </p>
                  </div>

                  <Money
                    amount={isIncome ? tx.amount : -tx.amount}
                    currency={account.currency}
                    signed
                    className="shrink-0 text-sm font-semibold text-brand-100"
                  />
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      )}
    </section>
  );
}
