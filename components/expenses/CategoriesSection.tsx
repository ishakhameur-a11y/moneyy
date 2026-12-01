"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { CircleDashed, Plus, Tag } from "lucide-react";
import { useCallback, useState } from "react";
import { CategoryBadge } from "@/components/CategoryBadge";
import { Money } from "@/components/Money";
import { budgetStatus } from "@/lib/calc";
import { CATEGORY_COLORS } from "@/lib/categoryColors";
import { fillTemplate, formatMoney } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import type { Category } from "@/lib/types";
import { CategorySheet } from "./CategorySheet";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

export function CategoriesSection() {
  const { t } = useI18n();
  const { ready, data, categorySpentThisMonthDZD } = useStore();
  const reduceMotion = useReducedMotion();

  // null = closed, { category: null } = creating, { category } = editing.
  const [sheet, setSheet] = useState<{ category: Category | null } | null>(null);
  const openCreate = useCallback(() => setSheet({ category: null }), []);
  const closeSheet = useCallback(() => setSheet(null), []);

  const hasCategories = data.categories.length > 0;
  const uncategorizedSpent = ready ? categorySpentThisMonthDZD(null) : 0;

  return (
    <>
      <section className="glass rounded-3xl p-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-brand-100/70">{t("categories.title")}</h2>
          {ready && hasCategories && (
            <button
              type="button"
              onClick={openCreate}
              className={`inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-3.5 py-2 text-sm font-semibold text-white shadow-glow ${focusRing}`}
            >
              <Plus className="size-4" strokeWidth={2} aria-hidden />
              {t("categories.new")}
            </button>
          )}
        </div>

        {ready && !hasCategories && (
          <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-white/15 px-4 py-8 text-center">
            <span className="mb-1 grid size-12 place-items-center rounded-2xl bg-brand-500/15 text-brand-400 shadow-glow">
              <Tag className="size-6" strokeWidth={1.75} aria-hidden />
            </span>
            <p className="text-base font-semibold text-brand-100">{t("categories.emptyTitle")}</p>
            <p className="text-sm text-brand-100/60">{t("categories.emptyHint")}</p>
            <button
              type="button"
              onClick={openCreate}
              className={`mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-4 py-2.5 text-sm font-semibold text-white shadow-glow ${focusRing}`}
            >
              <Plus className="size-4" strokeWidth={2} aria-hidden />
              {t("categories.createFirst")}
            </button>
          </div>
        )}

        {ready && hasCategories && (
          <>
            <p className="mt-1 text-xs text-brand-100/55">{t("categories.thisMonth")}</p>
            {/* Mounted once the data is read, so only categories added later animate in. */}
            <ul className="-mx-3 mt-3 space-y-1">
              <AnimatePresence initial={false}>
                {data.categories.map((category) => (
                  <motion.li
                    key={category.id}
                    initial={reduceMotion ? false : { opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: reduceMotion ? 0 : 0.25, ease: "easeOut" }}
                  >
                    <CategoryRow category={category} onSelect={() => setSheet({ category })} />
                  </motion.li>
                ))}
              </AnimatePresence>

              {uncategorizedSpent > 0 && (
                <li className="flex items-center gap-3 p-3">
                  <span
                    aria-hidden
                    className="grid size-10 shrink-0 place-items-center rounded-full bg-white/10 text-brand-100/70"
                  >
                    <CircleDashed className="size-5" strokeWidth={1.75} />
                  </span>
                  <span className="min-w-0 flex-1 truncate text-sm font-medium text-brand-100">
                    {t("categories.uncategorized")}
                  </span>
                  <Money
                    amount={uncategorizedSpent}
                    currency="DZD"
                    animate
                    className="shrink-0 text-sm font-semibold text-brand-100"
                  />
                </li>
              )}
            </ul>
          </>
        )}
      </section>

      {/* Outside the glass card: backdrop-filter would break position: fixed. */}
      <CategorySheet category={sheet?.category ?? null} open={sheet !== null} onClose={closeSheet} />
    </>
  );
}

function CategoryRow({ category, onSelect }: { category: Category; onSelect: () => void }) {
  const { t, language } = useI18n();
  const { ready, categorySpentThisMonthDZD } = useStore();
  const reduceMotion = useReducedMotion();

  const spent = categorySpentThisMonthDZD(category.id);
  const status =
    category.monthlyBudget !== null ? budgetStatus(spent, category.monthlyBudget) : null;

  return (
    <button
      type="button"
      onClick={onSelect}
      className={`w-full rounded-2xl p-3 text-start transition-colors active:bg-white/5 ${focusRing}`}
    >
      <span className="flex items-center gap-3">
        <CategoryBadge icon={category.icon} color={category.color} />
        <span className="min-w-0 flex-1 truncate text-sm font-medium text-brand-100">
          {category.name}
        </span>
        <span className="shrink-0 text-end">
          <Money
            amount={spent}
            currency="DZD"
            animate
            className="text-sm font-semibold text-brand-100"
          />
          {category.monthlyBudget !== null && (
            <span className="mt-0.5 block text-xs text-brand-100/55">
              {fillTemplate(t("categories.ofBudget"), {
                amount: formatMoney(category.monthlyBudget, "DZD", language),
              })}
            </span>
          )}
        </span>
      </span>

      {status && (
        <span className="mt-3 block">
          {/* The fill is a block inside the track, so it starts at the inline-start edge:
              right in Arabic, left in English. It stops at 100%; aria-valuenow keeps the real value. */}
          <span
            role="progressbar"
            aria-label={category.name}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={Math.round(status.percent)}
            className="block h-2 rounded-full bg-white/10"
          >
            <motion.span
              className={`block h-full rounded-full ${
                status.level === "over" ? "bg-loss" : status.level === "warn" ? "bg-warn" : ""
              }`}
              style={
                status.level === "ok" ? { backgroundColor: CATEGORY_COLORS[category.color] } : undefined
              }
              initial={{ width: "0%" }}
              animate={{ width: ready ? `${Math.min(100, status.percent)}%` : "0%" }}
              transition={reduceMotion ? { duration: 0 } : { duration: 0.8, ease: "easeOut" }}
            />
          </span>
          <span
            className={`mt-2 block text-xs ${
              status.level === "over"
                ? "text-loss"
                : status.level === "warn"
                  ? "text-warn"
                  : "text-brand-100/60"
            }`}
          >
            {status.remainingDZD >= 0
              ? fillTemplate(t("categories.remaining"), {
                  amount: formatMoney(status.remainingDZD, "DZD", language),
                })
              : fillTemplate(t("categories.over"), {
                  amount: formatMoney(-status.remainingDZD, "DZD", language),
                })}
          </span>
        </span>
      )}
    </button>
  );
}
