"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowDownToLine, ArrowUpFromLine, PiggyBank } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import { Money } from "@/components/Money";
import { groupByDay } from "@/lib/filters";
import { formatDate } from "@/lib/format";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import type { SavingsEntry } from "@/lib/types";
import { SavingsEntrySheet } from "./SavingsEntrySheet";

const PAGE_SIZE = 30;

export function SavingsHistory() {
  const { t, language } = useI18n();
  const { ready, data } = useStore();
  const reduceMotion = useReducedMotion();

  const [limit, setLimit] = useState(PAGE_SIZE);
  const [viewing, setViewing] = useState<SavingsEntry | null>(null);
  const closeDetails = useCallback(() => setViewing(null), []);

  const accountsById = useMemo(
    () => new Map(data.accounts.map((account) => [account.id, account])),
    [data.accounts],
  );
  const sorted = useMemo(
    () => [...data.savings].sort((a, b) => Date.parse(b.date) - Date.parse(a.date)),
    [data.savings],
  );
  // Days are worked out from the device clock, so the list is drawn after the data is read.
  const groups = useMemo(() => groupByDay(sorted.slice(0, limit), new Date()), [sorted, limit]);

  const motionProps = {
    initial: reduceMotion ? (false as const) : { opacity: 0, y: -8 },
    animate: { opacity: 1, y: 0 },
    transition: { duration: reduceMotion ? 0 : 0.25, ease: "easeOut" as const },
  };

  return (
    <>
      <section className="glass rounded-3xl p-5">
        <h2 className="text-sm font-medium text-brand-100/70">{t("savings.history")}</h2>

        {ready && sorted.length === 0 && (
          <p className="mt-6 mb-2 text-center text-sm text-brand-100/60">{t("savings.empty")}</p>
        )}

        {/* Mounted once the data is read, so only movements added later slide in. */}
        {ready && (
          <ul>
            <AnimatePresence initial={false}>
              {groups.flatMap((group) => [
                <motion.li key={`day-${group.key}`} {...motionProps}>
                  <h3 className="mt-5 mb-1 text-xs font-medium text-brand-100/55">
                    {group.kind === "today"
                      ? t("expenses.today")
                      : group.kind === "yesterday"
                        ? t("expenses.yesterday")
                        : formatDate(group.date, language)}
                  </h3>
                </motion.li>,
                ...group.items.map((entry, index) => {
                  const account = entry.accountId ? accountsById.get(entry.accountId) : undefined;
                  const isWithdraw = entry.kind === "withdraw";
                  const Icon =
                    entry.kind === "deposit"
                      ? ArrowDownToLine
                      : isWithdraw
                        ? ArrowUpFromLine
                        : PiggyBank;
                  // Deposits and withdrawals show their account; a split salary shows the salary's note.
                  const secondLine = account ? accountName(account, t) : entry.note;

                  return (
                    <motion.li
                      key={entry.id}
                      {...motionProps}
                      className={index > 0 ? "border-t border-white/5" : undefined}
                    >
                      <button
                        type="button"
                        onClick={() => setViewing(entry)}
                        className="flex w-full items-center gap-3 rounded-2xl py-3 text-start focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
                      >
                        <span className="grid size-10 shrink-0 place-items-center rounded-2xl bg-white/5">
                          <Icon
                            className={`size-5 ${isWithdraw ? "text-brand-100/80" : "text-gain"}`}
                            strokeWidth={1.75}
                            aria-hidden
                          />
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium text-brand-100">
                            {t(`savings.kind.${entry.kind}`)}
                          </span>
                          {secondLine && (
                            <span className="mt-0.5 block truncate text-xs text-brand-100/55">
                              {secondLine}
                            </span>
                          )}
                        </span>
                        <Money
                          amount={isWithdraw ? -entry.amountDZD : entry.amountDZD}
                          currency="DZD"
                          signed
                          className={`shrink-0 text-sm font-semibold ${
                            isWithdraw ? "text-brand-100" : "text-gain"
                          }`}
                        />
                      </button>
                    </motion.li>
                  );
                }),
              ])}
            </AnimatePresence>
          </ul>
        )}

        {ready && sorted.length > limit && (
          <button
            type="button"
            onClick={() => setLimit((current) => current + PAGE_SIZE)}
            className="mt-4 w-full rounded-2xl bg-white/5 py-3 text-sm font-medium text-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            {t("expenses.showMore")}
          </button>
        )}
      </section>

      {/* Outside the glass card: backdrop-filter would break position: fixed. */}
      <SavingsEntrySheet entry={viewing} onClose={closeDetails} />
    </>
  );
}
