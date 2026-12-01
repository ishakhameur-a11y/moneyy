import type { Category, Transaction, TransactionType } from "./types";

export const ALL = "all";
export const NO_CATEGORY = "none";

export interface TransactionFilters {
  type: typeof ALL | TransactionType;
  /** ALL, NO_CATEGORY, or a category id. Categories apply to expenses only. */
  categoryId: string;
  /** ALL or an account id. */
  accountId: string;
}

export const DEFAULT_FILTERS: TransactionFilters = {
  type: ALL,
  categoryId: ALL,
  accountId: ALL,
};

export function countActiveFilters(filters: TransactionFilters): number {
  return [filters.type, filters.categoryId, filters.accountId].filter((value) => value !== ALL)
    .length;
}

/** Newest first. The search matches the note and the category name, ignoring letter case. */
export function filterTransactions(
  transactions: readonly Transaction[],
  options: {
    query: string;
    filters: TransactionFilters;
    categoriesById: ReadonlyMap<string, Category>;
  },
): Transaction[] {
  const { filters, categoriesById } = options;
  const needle = options.query.trim().toLowerCase();

  const matches = transactions.filter((tx) => {
    if (filters.type !== ALL && tx.type !== filters.type) return false;
    if (filters.accountId !== ALL && tx.accountId !== filters.accountId) return false;

    if (filters.categoryId !== ALL) {
      if (tx.type !== "expense") return false;
      if (filters.categoryId === NO_CATEGORY) {
        if (tx.categoryId !== null) return false;
      } else if (tx.categoryId !== filters.categoryId) {
        return false;
      }
    }

    if (needle !== "") {
      const categoryName =
        tx.categoryId !== null ? (categoriesById.get(tx.categoryId)?.name ?? "") : "";
      if (!`${tx.note}\n${categoryName}`.toLowerCase().includes(needle)) return false;
    }
    return true;
  });

  return matches.sort((a, b) => Date.parse(b.date) - Date.parse(a.date));
}

export interface DayGroup<T extends { date: string } = Transaction> {
  key: string;
  kind: "today" | "yesterday" | "date";
  date: Date;
  items: T[];
}

function dayKey(date: Date): string {
  return `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
}

/** Groups a newest-first list (transactions, savings entries...) by calendar day (device time). */
export function groupByDay<T extends { date: string }>(
  items: readonly T[],
  now: Date,
): DayGroup<T>[] {
  const todayKey = dayKey(now);
  const yesterdayKey = dayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1));
  const groups: DayGroup<T>[] = [];

  for (const tx of items) {
    const date = new Date(tx.date);
    const key = dayKey(date);
    let group = groups[groups.length - 1];
    if (!group || group.key !== key) {
      const kind = key === todayKey ? "today" : key === yesterdayKey ? "yesterday" : "date";
      group = { key, kind, date, items: [] };
      groups.push(group);
    }
    group.items.push(tx);
  }

  return groups;
}
