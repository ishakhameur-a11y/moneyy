import type { Language } from "@/lib/i18n/config";
import { formatDate, formatMonthShort, formatWeekday } from "./format";
import { DEFAULT_SAR_USD_RATE, DEFAULT_USD_RATE } from "./storage";
import {
  ACCOUNT_NAME_MAX,
  CATEGORY_NAME_MAX,
  type Account,
  type AccountType,
  type AppData,
  type Category,
  type CategoryInput,
  type Currency,
  type IncomeKind,
  type MainCurrency,
  type SavingsEntry,
  type SpendingPeriod,
  type Transaction,
} from "./types";

/** Keeps balances free of floating-point drift (two decimals). */
export function round2(value: number): number {
  return Math.round(value * 100) / 100;
}

export function toDZD(amount: number, currency: Currency, usdRate: number): number {
  return currency === "USD" ? amount * usdRate : amount;
}

/** Dinars → the account's currency, to the cent. */
export function fromDZD(amountDZD: number, currency: Currency, usdRate: number): number {
  return currency === "USD" ? round2(amountDZD / usdRate) : round2(amountDZD);
}

/** Splits a salary: `savingsShare` goes to the savings, `accountAmount` stays in the account. */
export function splitSalary(
  amount: number,
  pct: number,
): { accountAmount: number; savingsShare: number } {
  const share = round2((amount * Math.min(100, Math.max(0, pct))) / 100);
  return { savingsShare: share, accountAmount: round2(amount - share) };
}

export function totalDZD(accounts: readonly Account[], usdRate: number): number {
  return accounts.reduce(
    (sum, account) => sum + toDZD(account.balance, account.currency, usdRate),
    0,
  );
}

export interface MonthTotals {
  income: number;
  expense: number;
}

/** Income and expense of the current calendar month (device time zone), in dinars. */
export function monthTotalsDZD(data: AppData, now: Date): MonthTotals {
  const currencyById = new Map(data.accounts.map((account) => [account.id, account.currency]));
  const totals: MonthTotals = { income: 0, expense: 0 };

  for (const tx of data.transactions) {
    const date = new Date(tx.date);
    if (date.getFullYear() !== now.getFullYear() || date.getMonth() !== now.getMonth()) continue;
    const currency = currencyById.get(tx.accountId) ?? "DZD";
    totals[tx.type] += toDZD(tx.amount, currency, data.settings.usdRate);
  }

  return totals;
}

/**
 * Adds the transaction first in the list and moves the account balance.
 * An expense takes its amount out of the account. A salary is split by the current savings
 * percentage: the account gets the rest and a "salary_split" entry puts the share in the savings.
 * Any other income goes to the account in full.
 * Returns the same object when it can't be applied. Only expenses keep a category, and only one that exists.
 */
export function applyTransaction(data: AppData, tx: Transaction, splitEntryId: string): AppData {
  const account = data.accounts.find((item) => item.id === tx.accountId);
  if (!account || !Number.isFinite(tx.amount) || tx.amount <= 0) return data;

  const isExpense = tx.type === "expense";
  const knownCategory =
    isExpense &&
    tx.categoryId !== null &&
    data.categories.some((category) => category.id === tx.categoryId);
  const incomeKind: IncomeKind | null = isExpense ? null : (tx.incomeKind ?? "salary");
  const split =
    incomeKind === "salary"
      ? splitSalary(tx.amount, data.settings.savingsPct)
      : { savingsShare: 0, accountAmount: tx.amount };

  const stored: Transaction = {
    ...tx,
    categoryId: knownCategory ? tx.categoryId : null,
    incomeKind,
    savingsShare: split.savingsShare,
  };
  const entry: SavingsEntry | null =
    split.savingsShare > 0
      ? {
          id: splitEntryId,
          kind: "salary_split",
          amountDZD: round2(toDZD(split.savingsShare, account.currency, data.settings.usdRate)),
          accountId: null,
          accountAmount: null,
          txId: tx.id,
          note: tx.note,
          date: tx.date,
        }
      : null;

  const delta = isExpense ? -tx.amount : split.accountAmount;
  return {
    ...data,
    accounts: data.accounts.map((item) =>
      item.id === account.id ? { ...item, balance: round2(item.balance + delta) } : item,
    ),
    transactions: [stored, ...data.transactions],
    savings: entry ? [entry, ...data.savings] : data.savings,
  };
}

/**
 * Removes a transaction and gives its effect back: an expense returns to the account, an income
 * leaves what the account received, and a split salary also takes its share out of the savings.
 */
export function removeTransaction(data: AppData, id: string): AppData {
  const tx = data.transactions.find((item) => item.id === id);
  if (!tx) return data;

  const delta = tx.type === "income" ? -round2(tx.amount - tx.savingsShare) : tx.amount;
  return {
    ...data,
    accounts: data.accounts.map((account) =>
      account.id === tx.accountId
        ? { ...account, balance: round2(account.balance + delta) }
        : account,
    ),
    transactions: data.transactions.filter((item) => item.id !== id),
    savings: data.savings.filter((entry) => entry.txId !== id),
  };
}

// ------------------------------------------------------------------ savings

function signedSavings(entry: SavingsEntry): number {
  return entry.kind === "withdraw" ? -entry.amountDZD : entry.amountDZD;
}

/** The savings pocket's balance, in dinars. */
export function savingsBalance(entries: readonly SavingsEntry[]): number {
  return round2(entries.reduce((sum, entry) => sum + signedSavings(entry), 0));
}

/** Net movement of the current calendar month (device time), in dinars. */
export function savingsMonthDelta(entries: readonly SavingsEntry[], now: Date): number {
  const start = new Date(now.getFullYear(), now.getMonth(), 1).getTime();
  const end = new Date(now.getFullYear(), now.getMonth() + 1, 1).getTime();
  let total = 0;
  for (const entry of entries) {
    const time = Date.parse(entry.date);
    if (time >= start && time < end) total += signedSavings(entry);
  }
  return round2(total);
}

export interface SavingsMonth {
  start: Date;
  /** Exclusive. */
  end: Date;
  /** The balance at the end of the month (the current month counts up to now). */
  balanceDZD: number;
}

const SAVINGS_MONTHS = 6;

/** The balance at the end of each of the last 6 calendar months, oldest first. */
export function savingsMonthlyBalances(
  entries: readonly SavingsEntry[],
  now: Date,
): SavingsMonth[] {
  const months: SavingsMonth[] = [];

  for (let back = SAVINGS_MONTHS - 1; back >= 0; back--) {
    const start = new Date(now.getFullYear(), now.getMonth() - back, 1);
    const end = new Date(now.getFullYear(), now.getMonth() - back + 1, 1);
    const limit = Math.min(end.getTime(), now.getTime() + 1);
    let total = 0;
    for (const entry of entries) {
      if (Date.parse(entry.date) < limit) total += signedSavings(entry);
    }
    months.push({ start, end, balanceDZD: round2(total) });
  }

  return months;
}

export interface SavingsMove {
  id: string;
  accountId: string;
  /** What the user typed, in dinars. */
  amountDZD: number;
  note: string;
  date: string;
}

function isPositive(value: number): boolean {
  return Number.isFinite(value) && value > 0;
}

/** Moves money from an account into the savings. Same object when it can't be applied. */
export function applyDeposit(data: AppData, move: SavingsMove): AppData {
  const account = data.accounts.find((item) => item.id === move.accountId);
  if (!account || !isPositive(move.amountDZD)) return data;

  const accountAmount = fromDZD(move.amountDZD, account.currency, data.settings.usdRate);
  if (accountAmount <= 0) return data;

  const entry: SavingsEntry = {
    id: move.id,
    kind: "deposit",
    amountDZD: round2(move.amountDZD),
    accountId: account.id,
    accountAmount,
    txId: null,
    note: move.note.trim(),
    date: move.date,
  };
  return {
    ...data,
    accounts: data.accounts.map((item) =>
      item.id === account.id ? { ...item, balance: round2(item.balance - accountAmount) } : item,
    ),
    savings: [entry, ...data.savings],
  };
}

/**
 * Moves money from the savings into an account. Refused (same object) when the amount is
 * invalid or larger than the savings balance.
 */
export function applyWithdraw(data: AppData, move: SavingsMove): AppData {
  const account = data.accounts.find((item) => item.id === move.accountId);
  if (!account || !isPositive(move.amountDZD)) return data;
  if (round2(move.amountDZD) > savingsBalance(data.savings)) return data;

  const accountAmount = fromDZD(move.amountDZD, account.currency, data.settings.usdRate);
  if (accountAmount <= 0) return data;

  const entry: SavingsEntry = {
    id: move.id,
    kind: "withdraw",
    amountDZD: round2(move.amountDZD),
    accountId: account.id,
    accountAmount,
    txId: null,
    note: move.note.trim(),
    date: move.date,
  };
  return {
    ...data,
    accounts: data.accounts.map((item) =>
      item.id === account.id ? { ...item, balance: round2(item.balance + accountAmount) } : item,
    ),
    savings: [entry, ...data.savings],
  };
}

/**
 * Deletes a deposit or a withdrawal and reverses both sides exactly (the stored account amount,
 * whatever the rate is now). A salary split can't be deleted here: it goes with its salary.
 */
export function removeSavingsEntry(data: AppData, id: string): AppData {
  const entry = data.savings.find((item) => item.id === id);
  if (!entry || entry.kind === "salary_split") return data;

  const amount = entry.accountAmount ?? 0;
  const delta = entry.kind === "deposit" ? amount : -amount;
  return {
    ...data,
    accounts: data.accounts.map((account) =>
      account.id === entry.accountId
        ? { ...account, balance: round2(account.balance + delta) }
        : account,
    ),
    savings: data.savings.filter((item) => item.id !== id),
  };
}

/** The share of each new salary that goes to the savings: a whole number from 0 to 100. */
export function withSavingsPct(data: AppData, pct: number): AppData {
  if (!Number.isFinite(pct)) return data;
  const next = Math.min(100, Math.max(0, Math.round(pct)));
  if (next === data.settings.savingsPct) return data;
  return { ...data, settings: { ...data.settings, savingsPct: next } };
}

// ---------------------------------------------------------------- categories

export type CategoryNameError = "empty" | "tooLong" | "duplicate";

/** Why a category name can't be used (checked after trimming, ignoring letter case), or null. */
export function categoryNameError(
  categories: readonly Category[],
  name: string,
  exceptId?: string,
): CategoryNameError | null {
  const clean = name.trim();
  if (clean === "") return "empty";
  if (clean.length > CATEGORY_NAME_MAX) return "tooLong";

  const key = clean.toLowerCase();
  const taken = categories.some(
    (category) => category.id !== exceptId && category.name.trim().toLowerCase() === key,
  );
  return taken ? "duplicate" : null;
}

function cleanBudget(value: number | null): number | null {
  return value !== null && Number.isFinite(value) && value > 0 ? round2(value) : null;
}

export function addCategoryToData(data: AppData, category: Category): AppData {
  if (categoryNameError(data.categories, category.name) !== null) return data;
  const stored: Category = {
    ...category,
    name: category.name.trim(),
    monthlyBudget: cleanBudget(category.monthlyBudget),
  };
  return { ...data, categories: [...data.categories, stored] };
}

export function updateCategoryInData(data: AppData, id: string, input: CategoryInput): AppData {
  if (!data.categories.some((category) => category.id === id)) return data;
  if (categoryNameError(data.categories, input.name, id) !== null) return data;

  return {
    ...data,
    categories: data.categories.map((category) =>
      category.id === id
        ? {
            ...category,
            name: input.name.trim(),
            icon: input.icon,
            color: input.color,
            monthlyBudget: cleanBudget(input.monthlyBudget),
          }
        : category,
    ),
  };
}

/** Deletes the category; its transactions stay, without a category. */
export function removeCategoryFromData(data: AppData, id: string): AppData {
  if (!data.categories.some((category) => category.id === id)) return data;
  return {
    ...data,
    categories: data.categories.filter((category) => category.id !== id),
    transactions: data.transactions.map((tx) =>
      tx.categoryId === id ? { ...tx, categoryId: null } : tx,
    ),
  };
}

/** This calendar month's expenses of one category (null = expenses without a category), in dinars. */
export function categorySpentDZD(data: AppData, categoryId: string | null, now: Date): number {
  const currencyById = new Map(data.accounts.map((account) => [account.id, account.currency]));
  let total = 0;

  for (const tx of data.transactions) {
    if (tx.type !== "expense" || tx.categoryId !== categoryId) continue;
    const date = new Date(tx.date);
    if (date.getFullYear() !== now.getFullYear() || date.getMonth() !== now.getMonth()) continue;
    total += toDZD(tx.amount, currencyById.get(tx.accountId) ?? "DZD", data.settings.usdRate);
  }

  return total;
}

export type BudgetLevel = "ok" | "warn" | "over";

export interface BudgetStatus {
  /** Real percentage, not capped at 100. */
  percent: number;
  /** Under 80%: ok. From 80% to 100%: warn. Above 100%: over. */
  level: BudgetLevel;
  /** Budget minus spent; negative when over. */
  remainingDZD: number;
}

const EPSILON = 1e-9;

export function budgetStatus(spentDZD: number, budgetDZD: number): BudgetStatus {
  const spent = round2(spentDZD);
  const percent = budgetDZD > 0 ? (spent / budgetDZD) * 100 : 0;
  const level: BudgetLevel =
    percent < 80 - EPSILON ? "ok" : percent <= 100 + EPSILON ? "warn" : "over";
  return { percent, level, remainingDZD: round2(budgetDZD - spent) };
}

// -------------------------------------------------------------------- chart

export interface SpendingBucket {
  label: string;
  start: Date;
  /** Exclusive. */
  end: Date;
  totalDZD: number;
}

const DAILY_BARS = 7;
const WEEKLY_BARS = 6;
const MONTHLY_BARS = 6;

interface Range {
  label: string;
  start: Date;
  end: Date;
}

function rangesFor(period: SpendingPeriod, now: Date, language: Language): Range[] {
  const year = now.getFullYear();
  const month = now.getMonth();
  const day = now.getDate();
  const ranges: Range[] = [];

  if (period === "daily") {
    // The last 7 days, ending today.
    for (let back = DAILY_BARS - 1; back >= 0; back--) {
      const start = new Date(year, month, day - back);
      const end = new Date(year, month, day - back + 1);
      ranges.push({ label: formatWeekday(start, language), start, end });
    }
  } else if (period === "weekly") {
    // The last 6 runs of 7 days, the newest ending today.
    for (let back = WEEKLY_BARS - 1; back >= 0; back--) {
      const start = new Date(year, month, day - 6 - back * 7);
      const end = new Date(year, month, day + 1 - back * 7);
      ranges.push({ label: formatDate(start, language), start, end });
    }
  } else {
    // The last 6 calendar months, ending with the current one.
    for (let back = MONTHLY_BARS - 1; back >= 0; back--) {
      const start = new Date(year, month - back, 1);
      const end = new Date(year, month - back + 1, 1);
      ranges.push({ label: formatMonthShort(start, language), start, end });
    }
  }

  return ranges;
}

/**
 * Expenses only (income is left out), in dinars, oldest bucket first, by device time.
 * Pure: pass `now` and the language for the labels.
 */
export function spendingBuckets(
  data: AppData,
  period: SpendingPeriod,
  now: Date,
  language: Language,
): SpendingBucket[] {
  const ranges = rangesFor(period, now, language);
  const totals = ranges.map(() => 0);
  const currencyById = new Map(data.accounts.map((account) => [account.id, account.currency]));

  for (const tx of data.transactions) {
    if (tx.type !== "expense") continue;
    const time = Date.parse(tx.date);
    const index = ranges.findIndex(
      (range) => time >= range.start.getTime() && time < range.end.getTime(),
    );
    if (index === -1) continue;
    totals[index] += toDZD(tx.amount, currencyById.get(tx.accountId) ?? "DZD", data.settings.usdRate);
  }

  return ranges.map((range, index) => ({ ...range, totalDZD: totals[index] }));
}

// ------------------------------------------------------------------ settings

export const USD_RATE_MIN = 1;
export const USD_RATE_MAX = 10000;

/** Dinars per dollar: from 1 to 10000, at most two decimals. */
export function isValidUsdRate(value: number): boolean {
  return Number.isFinite(value) && value >= USD_RATE_MIN && value <= USD_RATE_MAX;
}

/** Same object when the rate is out of range or didn't change. */
export function withUsdRate(data: AppData, rate: number): AppData {
  if (!isValidUsdRate(rate)) return data;
  const next = round2(rate);
  if (next === data.settings.usdRate) return data;
  return { ...data, settings: { ...data.settings, usdRate: next } };
}

/** Same object when the currency didn't change. The dollar rate moves to the new currency's default. */
export function withMainCurrency(data: AppData, currency: MainCurrency): AppData {
  if (currency === data.settings.mainCurrency) return data;
  return {
    ...data,
    settings: {
      ...data.settings,
      mainCurrency: currency,
      usdRate: currency === "SAR" ? DEFAULT_SAR_USD_RATE : DEFAULT_USD_RATE,
    },
  };
}

export function withBackupDone(data: AppData, now: Date): AppData {
  return { ...data, settings: { ...data.settings, lastBackupAt: now.toISOString() } };
}

// ------------------------------------------------------------------ accounts

export type AccountNameError = "tooLong" | "duplicate" | "needsName";

/** What the account is called on screen, for the language in use. */
export type AccountLabeler = (account: Pick<Account, "type" | "name">) => string;

/** Empty or blank text means "no custom name" (the default of the type). */
export function cleanAccountName(name: string | null): string | null {
  const clean = name?.trim() ?? "";
  return clean === "" ? null : clean;
}

/**
 * Why this name (or the default one, when null) can't be used for an account of this type, or null.
 * The name shown on screen must be unique among the accounts, ignoring letter case.
 */
export function accountNameError(
  accounts: readonly Account[],
  type: AccountType,
  name: string | null,
  label: AccountLabeler,
  exceptId?: string,
): AccountNameError | null {
  const clean = cleanAccountName(name);
  if (clean !== null && clean.length > ACCOUNT_NAME_MAX) return "tooLong";

  const key = label({ type, name: clean }).trim().toLowerCase();
  const taken = accounts.some(
    (account) => account.id !== exceptId && label(account).trim().toLowerCase() === key,
  );
  if (!taken) return null;
  return clean === null ? "needsName" : "duplicate";
}

export interface NewAccount {
  id: string;
  type: AccountType;
  currency: Currency;
  name: string | null;
  /** At least 0. */
  openingBalance: number;
}

/**
 * Adds an account with its opening balance. The balance is not a transaction: it never shows up
 * in the history or in the month's income. Same object when it can't be applied.
 */
export function addAccountToData(data: AppData, input: NewAccount, label: AccountLabeler): AppData {
  if (!Number.isFinite(input.openingBalance) || input.openingBalance < 0) return data;
  if (accountNameError(data.accounts, input.type, input.name, label) !== null) return data;

  const account: Account = {
    id: input.id,
    type: input.type,
    currency: input.currency,
    balance: round2(input.openingBalance),
    name: cleanAccountName(input.name),
  };
  return { ...data, accounts: [...data.accounts, account] };
}

export function renameAccountInData(
  data: AppData,
  id: string,
  name: string | null,
  label: AccountLabeler,
): AppData {
  const account = data.accounts.find((item) => item.id === id);
  if (!account) return data;
  if (accountNameError(data.accounts, account.type, name, label, id) !== null) return data;

  const next = cleanAccountName(name);
  if (next === account.name) return data;
  return {
    ...data,
    accounts: data.accounts.map((item) => (item.id === id ? { ...item, name: next } : item)),
  };
}

export type DeleteAccountBlock = "last" | "hasTransactions" | "hasSavings";

/** An account can go only when it has no transaction and no savings deposit or withdrawal. */
export function canDeleteAccount(
  data: AppData,
  id: string,
): { ok: true } | { ok: false; reason: DeleteAccountBlock } {
  if (data.accounts.length <= 1) return { ok: false, reason: "last" };
  if (data.transactions.some((tx) => tx.accountId === id)) {
    return { ok: false, reason: "hasTransactions" };
  }
  if (data.savings.some((entry) => entry.accountId === id)) {
    return { ok: false, reason: "hasSavings" };
  }
  return { ok: true };
}

/** Same object when the account doesn't exist or can't be deleted. */
export function removeAccountFromData(data: AppData, id: string): AppData {
  if (!data.accounts.some((account) => account.id === id)) return data;
  if (!canDeleteAccount(data, id).ok) return data;
  return { ...data, accounts: data.accounts.filter((account) => account.id !== id) };
}
