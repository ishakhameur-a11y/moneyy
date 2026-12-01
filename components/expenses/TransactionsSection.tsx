"use client";

import { Search, SlidersHorizontal } from "lucide-react";
import { useCallback, useMemo, useState } from "react";
import {
  DEFAULT_FILTERS,
  countActiveFilters,
  filterTransactions,
  groupByDay,
  type TransactionFilters,
} from "@/lib/filters";
import { formatDate } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import type { Transaction } from "@/lib/types";
import { FilterSheet } from "./FilterSheet";
import { TransactionDetailsSheet } from "./TransactionDetailsSheet";
import { TransactionRow } from "./TransactionRow";

const PAGE_SIZE = 30;

export function TransactionsSection() {
  const { t, language } = useI18n();
  const { ready, data } = useStore();

  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState<TransactionFilters>(DEFAULT_FILTERS);
  const [limit, setLimit] = useState(PAGE_SIZE);
  const [filterOpen, setFilterOpen] = useState(false);
  const [viewing, setViewing] = useState<Transaction | null>(null);

  const closeFilters = useCallback(() => setFilterOpen(false), []);
  const closeDetails = useCallback(() => setViewing(null), []);

  const categoriesById = useMemo(
    () => new Map(data.categories.map((category) => [category.id, category])),
    [data.categories],
  );
  const accountsById = useMemo(
    () => new Map(data.accounts.map((account) => [account.id, account])),
    [data.accounts],
  );
  const results = useMemo(
    () => filterTransactions(data.transactions, { query, filters, categoriesById }),
    [data.transactions, query, filters, categoriesById],
  );
  // Days are worked out from the device clock, so the list is drawn after the data is read.
  const groups = useMemo(() => groupByDay(results.slice(0, limit), new Date()), [results, limit]);

  const activeCount = countActiveFilters(filters);

  return (
    <>
      <section className="glass rounded-3xl p-5">
        <h2 className="text-sm font-medium text-brand-100/70">{t("expenses.transactions")}</h2>

        <div className="mt-3 flex items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <Search
              aria-hidden
              strokeWidth={1.75}
              className="pointer-events-none absolute inset-y-0 start-4 my-auto size-4 text-brand-100/50"
            />
            <input
              value={query}
              onChange={(event) => {
                setQuery(event.target.value);
                setLimit(PAGE_SIZE);
              }}
              inputMode="search"
              enterKeyHint="search"
              autoComplete="off"
              placeholder={t("expenses.search")}
              aria-label={t("expenses.search")}
              className="w-full rounded-2xl border border-white/10 bg-white/5 py-3 ps-11 pe-4 text-sm text-brand-100 placeholder:text-brand-100/40 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
            />
          </div>
          <button
            type="button"
            onClick={() => setFilterOpen(true)}
            aria-haspopup="dialog"
            aria-label={activeCount > 0 ? `${t("expenses.filter")} ${activeCount}` : undefined}
            className="inline-flex shrink-0 items-center gap-2 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm font-medium text-brand-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
          >
            <SlidersHorizontal className="size-4" strokeWidth={1.75} aria-hidden />
            {t("expenses.filter")}
            {activeCount > 0 && (
              <span
                aria-hidden
                className="grid size-5 place-items-center rounded-full bg-brand-500 text-[11px] font-semibold text-white"
              >
                {activeCount}
              </span>
            )}
          </button>
        </div>

        {ready && data.transactions.length === 0 && (
          <p className="mt-6 mb-2 text-center text-sm text-brand-100/60">{t("expenses.emptyList")}</p>
        )}

        {ready && data.transactions.length > 0 && results.length === 0 && (
          <p className="mt-6 mb-2 text-center text-sm text-brand-100/60">{t("expenses.noResults")}</p>
        )}

        {ready &&
          groups.map((group) => (
            <div key={group.key}>
              <h3 className="mt-5 mb-1 text-xs font-medium text-brand-100/55">
                {group.kind === "today"
                  ? t("expenses.today")
                  : group.kind === "yesterday"
                    ? t("expenses.yesterday")
                    : formatDate(group.date, language)}
              </h3>
              <ul className="divide-y divide-white/5">
                {group.items.map((tx) => {
                  const account = accountsById.get(tx.accountId);
                  if (!account) return null;
                  const category =
                    tx.type === "expense" && tx.categoryId !== null
                      ? categoriesById.get(tx.categoryId)
                      : undefined;
                  return (
                    <TransactionRow
                      key={tx.id}
                      tx={tx}
                      account={account}
                      category={category}
                      onSelect={() => setViewing(tx)}
                    />
                  );
                })}
              </ul>
            </div>
          ))}

        {ready && results.length > limit && (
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
      <FilterSheet
        open={filterOpen}
        onClose={closeFilters}
        filters={filters}
        onChange={(next) => {
          setFilters(next);
          setLimit(PAGE_SIZE);
        }}
      />
      <TransactionDetailsSheet transaction={viewing} onClose={closeDetails} />
    </>
  );
}
