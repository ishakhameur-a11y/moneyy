"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useMemo, useState } from "react";
import { Money } from "@/components/Money";
import { SegmentedControl } from "@/components/SegmentedControl";
import { spendingBuckets } from "@/lib/calc";
import { formatBucketRange, formatMoney } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import type { SpendingPeriod } from "@/lib/types";

const PERIODS: readonly SpendingPeriod[] = ["daily", "weekly", "monthly"];
// Zero (or tiny) bars keep a sliver of height so they never look full or missing.
const MIN_BAR_PERCENT = 3;

export function SpendingChart() {
  const { t, language } = useI18n();
  const { ready, data } = useStore();
  const reduceMotion = useReducedMotion();

  const [period, setPeriod] = useState<SpendingPeriod>("daily");
  // null = the newest bar, which is the default after opening or switching the period.
  const [picked, setPicked] = useState<number | null>(null);

  const buckets = useMemo(
    () => spendingBuckets(data, period, new Date(), language),
    [data, period, language],
  );
  const index = picked !== null && picked < buckets.length ? picked : buckets.length - 1;
  const selected = buckets[index];
  const maxTotal = Math.max(...buckets.map((bucket) => bucket.totalDZD));
  const hasSpending = maxTotal > 0;

  function changePeriod(next: SpendingPeriod) {
    setPeriod(next);
    setPicked(null);
  }

  return (
    <section className="glass rounded-3xl p-5">
      <h2 className="text-sm font-medium text-brand-100/70">{t("expenses.spending")}</h2>

      <SegmentedControl
        className="mt-3"
        label={t("expenses.period.label")}
        value={period}
        onChange={changePeriod}
        options={PERIODS.map((value) => ({ value, label: t(`expenses.period.${value}`) }))}
      />

      <div className="mt-5">
        <Money
          amount={ready ? selected.totalDZD : 0}
          currency="DZD"
          animate
          className="text-3xl font-bold text-brand-100"
        />
        {/* Dates depend on the device clock, so they are drawn after the data is read. */}
        <p className="mt-1 min-h-5 text-sm text-brand-100/60">
          {ready ? formatBucketRange(period, selected.start, selected.end, language) : null}
        </p>
      </div>

      <div className="mt-5 h-44">
        {ready && (
          // Keyed by period: the bars grow again from the bottom when the period changes.
          // Columns follow the writing direction: oldest at the start side, newest at the end.
          <div key={period} className="-mx-2 flex h-full items-stretch justify-between gap-1">
            {buckets.map((bucket, i) => {
              const isSelected = i === index;
              const percent = hasSpending
                ? Math.max(MIN_BAR_PERCENT, (bucket.totalDZD / maxTotal) * 100)
                : MIN_BAR_PERCENT;

              return (
                <button
                  key={bucket.start.getTime()}
                  type="button"
                  aria-pressed={isSelected}
                  aria-label={`${bucket.label} ${formatMoney(bucket.totalDZD, "DZD", language)}`}
                  onClick={() => setPicked(i)}
                  className="flex h-full min-w-0 flex-1 flex-col rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
                >
                  <span className="relative block w-full flex-1">
                    <motion.span
                      className={`absolute inset-x-0 bottom-0 mx-auto block w-full max-w-9 rounded-xl transition-colors ${
                        isSelected ? "bg-brand-400 shadow-glow-strong" : "bg-white/10"
                      }`}
                      initial={{ height: "0%" }}
                      animate={{ height: `${percent}%` }}
                      transition={
                        reduceMotion
                          ? { duration: 0 }
                          : { duration: 0.7, ease: "easeOut", delay: i * 0.04 }
                      }
                    />
                  </span>
                  <span
                    className={`mt-2 block h-8 text-center text-[11px] leading-4 ${
                      isSelected ? "font-semibold text-brand-100" : "text-brand-100/55"
                    }`}
                  >
                    {bucket.label}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {ready && !hasSpending && (
        <p className="mt-3 text-center text-sm text-brand-100/60">{t("expenses.noSpending")}</p>
      )}
    </section>
  );
}
