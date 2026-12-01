"use client";

import { motion, useReducedMotion } from "framer-motion";
import { useId, useMemo, useState } from "react";
import { Money } from "@/components/Money";
import { savingsMonthlyBalances } from "@/lib/calc";
import { formatBucketRange, formatMoney, formatMonthShort } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

// Space kept above and below the line, in percent of the plot height.
const PLOT_PAD = 14;

export function SavingsGrowthChart() {
  const { t, language } = useI18n();
  const { ready, data } = useStore();
  const reduceMotion = useReducedMotion();
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, "");
  const clipId = `${uid}-clip`;
  const fillId = `${uid}-fill`;

  // null = the current month, which is the default after opening the screen.
  const [picked, setPicked] = useState<number | null>(null);

  const months = useMemo(() => savingsMonthlyBalances(data.savings, new Date()), [data.savings]);
  const index = picked !== null && picked < months.length ? picked : months.length - 1;
  const selected = months[index];

  const values = months.map((month) => month.balanceDZD);
  const hasSavings = values.some((value) => value !== 0);
  // The scale always includes 0, so a flat positive balance doesn't look like a dive.
  const low = Math.min(0, ...values);
  const high = Math.max(0, ...values);
  const yOf = (value: number) =>
    high === low ? 75 : 100 - PLOT_PAD - ((value - low) / (high - low)) * (100 - 2 * PLOT_PAD);
  const points = months.map((_, i) => ({ x: ((i + 0.5) / months.length) * 100, y: yOf(values[i]) }));
  const line = points
    .map((point, i) => `${i === 0 ? "M" : "L"}${point.x.toFixed(2)} ${point.y.toFixed(2)}`)
    .join(" ");
  const first = points[0];
  const last = points[points.length - 1];
  const area = `${line} L${last.x.toFixed(2)} 100 L${first.x.toFixed(2)} 100 Z`;

  return (
    <section className="glass rounded-3xl p-5">
      <h2 className="text-sm font-medium text-brand-100/70">{t("savings.growth")}</h2>

      <div className="mt-4">
        <Money
          amount={ready ? selected.balanceDZD : 0}
          currency="DZD"
          animate
          className={`text-3xl font-bold ${
            ready && selected.balanceDZD < 0 ? "text-loss" : "text-brand-100"
          }`}
        />
        {/* Dates depend on the device clock, so they are drawn after the data is read. */}
        <p className="mt-1 min-h-5 text-sm text-brand-100/60">
          {ready ? formatBucketRange("monthly", selected.start, selected.end, language) : null}
        </p>
      </div>

      <div role="group" aria-label={t("savings.growthChart")} className="relative mt-5 h-44">
        {ready && (
          <>
            {/* The line is drawn left to right in the SVG; it is mirrored in Arabic so the oldest
                month is at the start side (right) and the newest at the end side (left). */}
            <svg
              aria-hidden
              viewBox="0 0 100 100"
              preserveAspectRatio="none"
              className="pointer-events-none absolute inset-x-0 top-0 h-[calc(100%-2.5rem)] w-full overflow-visible rtl:-scale-x-100"
            >
              <defs>
                <linearGradient id={fillId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" className="text-brand-500" stopColor="currentColor" stopOpacity="0.4" />
                  <stop offset="1" className="text-brand-500" stopColor="currentColor" stopOpacity="0" />
                </linearGradient>
                <clipPath id={clipId}>
                  <motion.rect
                    x={0}
                    y={-20}
                    height={140}
                    initial={{ width: reduceMotion ? 100 : 0 }}
                    animate={{ width: 100 }}
                    transition={reduceMotion ? { duration: 0 } : { duration: 1, ease: "easeOut" }}
                  />
                </clipPath>
              </defs>
              <motion.path
                d={area}
                fill={`url(#${fillId})`}
                initial={{ opacity: reduceMotion ? 1 : 0 }}
                animate={{ opacity: 1 }}
                transition={reduceMotion ? { duration: 0 } : { duration: 0.6, delay: 0.8 }}
              />
              <g clipPath={`url(#${clipId})`}>
                <path
                  d={line}
                  fill="none"
                  strokeWidth={2.5}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  vectorEffect="non-scaling-stroke"
                  className="stroke-brand-400"
                />
              </g>
            </svg>

            <div className="relative flex h-full">
              {months.map((month, i) => {
                const isSelected = i === index;
                const label = formatMonthShort(month.start, language);
                return (
                  <button
                    key={month.start.getTime()}
                    type="button"
                    aria-pressed={isSelected}
                    aria-label={`${label} ${formatMoney(month.balanceDZD, "DZD", language)}`}
                    onClick={() => setPicked(i)}
                    className="flex h-full min-w-0 flex-1 flex-col rounded-xl focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
                  >
                    <span className="relative block w-full flex-1">
                      <motion.span
                        aria-hidden
                        className={`absolute inset-x-0 mx-auto block -translate-y-1/2 rounded-full transition-[width,height,background-color,box-shadow] ${
                          isSelected
                            ? "size-3.5 bg-brand-400 shadow-glow-strong ring-2 ring-brand-100/70"
                            : "size-2 bg-brand-400/70"
                        }`}
                        style={{ top: `${points[i].y}%` }}
                        initial={{ opacity: reduceMotion ? 1 : 0 }}
                        animate={{ opacity: 1 }}
                        transition={
                          reduceMotion ? { duration: 0 } : { duration: 0.3, delay: 0.15 + i * 0.15 }
                        }
                      />
                    </span>
                    <span
                      className={`mt-2 block h-8 text-center text-[11px] leading-4 ${
                        isSelected ? "font-semibold text-brand-100" : "text-brand-100/55"
                      }`}
                    >
                      {label}
                    </span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>

      {ready && !hasSavings && (
        <p className="mt-3 text-center text-sm text-brand-100/60">{t("savings.noSavings")}</p>
      )}
    </section>
  );
}
