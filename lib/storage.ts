import { CATEGORY_COLOR_KEYS } from "./categoryColors";
import { CATEGORY_ICON_KEYS } from "./categoryIcons";
import {
  ACCOUNT_NAME_MAX,
  CATEGORY_NAME_MAX,
  SAVINGS_KINDS,
  type Account,
  type AppData,
  type Category,
  type SavingsEntry,
  type Transaction,
} from "./types";

// The only file that touches the app's data in localStorage.
// The key keeps its "v1" name on purpose: the data version lives inside the saved object.
const STORAGE_KEY = "money-app:v1";
// One slot, replaced by every import: what the data was just before it was replaced.
export const BEFORE_IMPORT_KEY = "money-app:v1:before-import";

export const DEFAULT_USD_RATE = 135;
/** Riyals per dollar (the riyal is pegged). */
export const DEFAULT_SAR_USD_RATE = 3.75;
export const DEFAULT_SAVINGS_PCT = 50;

/** Written in every exported file so an import can tell it is ours. */
export const BACKUP_APP_ID = "money-app";

export function createDefaultData(): AppData {
  return {
    version: 4,
    accounts: [
      { id: "cash", type: "cash", currency: "DZD", balance: 0, name: null },
      { id: "bank", type: "bank", currency: "DZD", balance: 0, name: null },
      { id: "card", type: "card", currency: "USD", balance: 0, name: null },
    ],
    transactions: [],
    categories: [],
    savings: [],
    settings: { mainCurrency: "DZD", usdRate: DEFAULT_USD_RATE, savingsPct: DEFAULT_SAVINGS_PCT, lastBackupAt: null },
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return typeof value === "string" && (list as readonly string[]).includes(value);
}

function isValidDate(value: unknown): value is string {
  return typeof value === "string" && !Number.isNaN(Date.parse(value));
}

// ------------------------------------------------------------------ items
// Every reader takes the saved version, because older versions lack newer fields.
// A broken item is dropped (or repaired) on its own: one bad entry never throws away the rest.

function readAccount(value: unknown, version: number): Account | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !(value.type === "cash" || value.type === "bank" || value.type === "card") ||
    !(value.currency === "DZD" || value.currency === "USD") ||
    !isFiniteNumber(value.balance)
  ) {
    return null;
  }

  // Version 4 added the name. A name that isn't usable goes back to the default of the type.
  let name: string | null = null;
  if (version >= 4 && typeof value.name === "string") {
    const clean = value.name.trim();
    if (clean.length >= 1 && clean.length <= ACCOUNT_NAME_MAX) name = clean;
  }

  return { id: value.id, type: value.type, currency: value.currency, balance: value.balance, name };
}

function readTransaction(value: unknown, version: number): Transaction | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !(value.type === "income" || value.type === "expense") ||
    !isFiniteNumber(value.amount) ||
    value.amount <= 0 ||
    typeof value.accountId !== "string" ||
    !isValidDate(value.date) ||
    typeof value.note !== "string"
  ) {
    return null;
  }

  // Version 2 added the category (checked against the real categories later).
  let categoryId: string | null = null;
  if (version >= 2) {
    if (value.categoryId !== null && typeof value.categoryId !== "string") return null;
    categoryId = value.categoryId;
  }

  // Version 3 added the income kind and the part sent to the savings.
  // Older income stays "other" income with nothing sent to the savings.
  let incomeKind: Transaction["incomeKind"] = value.type === "income" ? "other" : null;
  let savingsShare = 0;
  if (version >= 3) {
    const share = value.savingsShare;
    const kind = value.incomeKind === "salary" || value.incomeKind === "other" ? value.incomeKind : null;
    const kindOk = value.type === "income" ? kind !== null : value.incomeKind === null;
    if (
      !kindOk ||
      !isFiniteNumber(share) ||
      share < 0 ||
      share > value.amount ||
      (kind !== "salary" && share !== 0)
    ) {
      return null;
    }
    incomeKind = kind;
    savingsShare = share;
  }

  return {
    id: value.id,
    type: value.type,
    amount: value.amount,
    accountId: value.accountId,
    date: value.date,
    note: value.note,
    categoryId: value.type === "expense" ? categoryId : null,
    incomeKind,
    savingsShare,
  };
}

function readCategory(value: unknown): Category | null {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.name !== "string") {
    return null;
  }
  const name = value.name.trim();
  if (
    name.length < 1 ||
    name.length > CATEGORY_NAME_MAX ||
    !isOneOf(CATEGORY_ICON_KEYS, value.icon) ||
    !isOneOf(CATEGORY_COLOR_KEYS, value.color) ||
    !(value.monthlyBudget === null || (isFiniteNumber(value.monthlyBudget) && value.monthlyBudget > 0))
  ) {
    return null;
  }
  return { id: value.id, name, icon: value.icon, color: value.color, monthlyBudget: value.monthlyBudget };
}

function readSavingsEntry(value: unknown): SavingsEntry | null {
  if (
    !isRecord(value) ||
    typeof value.id !== "string" ||
    !isOneOf(SAVINGS_KINDS, value.kind) ||
    !isFiniteNumber(value.amountDZD) ||
    value.amountDZD <= 0 ||
    !(value.accountId === null || typeof value.accountId === "string") ||
    !(value.accountAmount === null || (isFiniteNumber(value.accountAmount) && value.accountAmount > 0)) ||
    !(value.txId === null || typeof value.txId === "string") ||
    typeof value.note !== "string" ||
    !isValidDate(value.date)
  ) {
    return null;
  }
  return {
    id: value.id,
    kind: value.kind,
    amountDZD: value.amountDZD,
    accountId: value.accountId,
    accountAmount: value.accountAmount,
    txId: value.txId,
    note: value.note,
    date: value.date,
  };
}

/** The valid items of a list, in order, without repeated ids. */
function readList<T extends { id: string }>(value: unknown, read: (item: unknown) => T | null): T[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const kept: T[] = [];
  for (const item of value) {
    const parsed = read(item);
    if (!parsed || seen.has(parsed.id)) continue;
    seen.add(parsed.id);
    kept.push(parsed);
  }
  return kept;
}

// ---------------------------------------------------------------- migrate

/** A backup file wraps the data: { app, exportedAt, data }. Older raw saves have no wrapper. */
function unwrap(raw: unknown): unknown {
  return isRecord(raw) && raw.app === BACKUP_APP_ID && "data" in raw ? raw.data : raw;
}

/**
 * Turns anything that was ever saved by the app (versions 1 to 4, or a backup file) into the
 * current data, or returns null when it isn't the app's data at all.
 * Used by both the load at start-up and the import, so they can't disagree.
 * Valid data comes through unchanged. Broken items are dropped one by one (a transaction of a
 * missing account, a savings movement pointing at nothing, ...); a category that no longer
 * exists is cleared from its transactions.
 */
export function migrate(raw: unknown): AppData | null {
  const value = unwrap(raw);
  if (!isRecord(value)) return null;

  const version = value.version;
  if (version !== 1 && version !== 2 && version !== 3 && version !== 4) return null;

  const accounts = readList(value.accounts, (item) => readAccount(item, version));
  if (accounts.length === 0 || !isRecord(value.settings)) return null;

  const { usdRate, savingsPct, lastBackupAt, mainCurrency } = value.settings;
  if (!isFiniteNumber(usdRate) || usdRate <= 0) return null;

  const accountIds = new Set(accounts.map((account) => account.id));

  const categories: Category[] = [];
  if (version >= 2) {
    const names = new Set<string>();
    for (const category of readList(value.categories, readCategory)) {
      const key = category.name.toLowerCase();
      if (names.has(key)) continue;
      names.add(key);
      categories.push(category);
    }
  }
  const categoryIds = new Set(categories.map((category) => category.id));

  const transactions = readList(value.transactions, (item) => readTransaction(item, version))
    .filter((tx) => accountIds.has(tx.accountId))
    .map((tx) =>
      tx.categoryId !== null && !categoryIds.has(tx.categoryId) ? { ...tx, categoryId: null } : tx,
    );

  const incomeIds = new Set(transactions.filter((tx) => tx.type === "income").map((tx) => tx.id));
  const savings =
    version >= 3
      ? readList(value.savings, readSavingsEntry).filter((entry) =>
          entry.kind === "salary_split"
            ? entry.txId !== null && incomeIds.has(entry.txId)
            : entry.accountId !== null && accountIds.has(entry.accountId) && entry.accountAmount !== null,
        )
      : [];

  return {
    version: 4,
    accounts,
    transactions,
    categories,
    savings,
    settings: {
      // Added after version 4 without a bump: a file without it stays in dinars.
      mainCurrency: mainCurrency === "SAR" ? "SAR" : "DZD",
      usdRate,
      // A percentage outside 0–100 (or none, before version 3) goes back to the default.
      savingsPct:
        version >= 3 && isFiniteNumber(savingsPct) && savingsPct >= 0 && savingsPct <= 100
          ? Math.round(savingsPct)
          : DEFAULT_SAVINGS_PCT,
      lastBackupAt: version >= 4 && isValidDate(lastBackupAt) ? lastBackupAt : null,
    },
  };
}

// ---------------------------------------------------------------- backup file

/** The text of a backup file. */
export function serializeBackup(data: AppData, now: Date): string {
  return JSON.stringify({ app: BACKUP_APP_ID, exportedAt: now.toISOString(), data }, null, 2);
}

export interface ParsedBackup {
  data: AppData;
  /** When the file was exported, or null for a raw save that has no such date. */
  exportedAt: string | null;
}

/** null when the text isn't JSON or isn't the app's data. */
export function parseBackup(text: string): ParsedBackup | null {
  try {
    const parsed: unknown = JSON.parse(text);
    const data = migrate(parsed);
    if (!data) return null;
    const exportedAt =
      isRecord(parsed) && parsed.app === BACKUP_APP_ID && isValidDate(parsed.exportedAt)
        ? parsed.exportedAt
        : null;
    return { data, exportedAt };
  } catch {
    return null;
  }
}

// ---------------------------------------------------------------- storage

/**
 * Saved data (older versions are upgraded to 4 and saved again), or fresh defaults when there
 * is none or it is corrupt.
 */
export function loadData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return createDefaultData();

    const parsed: unknown = JSON.parse(raw);
    const data = migrate(parsed);
    if (!data) return createDefaultData();

    if (isRecord(parsed) && parsed.version !== 4) saveData(data);
    return data;
  } catch {
    return createDefaultData();
  }
}

export function saveData(data: AppData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage can be full or blocked; the app keeps working from memory.
  }
}

/** Keeps what the data was just before an import replaces it (one slot, overwritten each time). */
export function saveBeforeImport(data: AppData): void {
  try {
    localStorage.setItem(BEFORE_IMPORT_KEY, JSON.stringify(data));
  } catch {
    // Same as saveData: never block the import because of storage.
  }
}
