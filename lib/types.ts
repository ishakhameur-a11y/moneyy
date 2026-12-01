import type { CategoryColorKey } from "./categoryColors";
import type { CategoryIconKey } from "./categoryIcons";

export type { CategoryColorKey, CategoryIconKey };

export type Currency = "DZD" | "USD";
/** The app's main currency. Internally the "DZD" currency means "the main currency". */
export type MainCurrency = "DZD" | "SAR";
export const MAIN_CURRENCIES = ["DZD", "SAR"] as const;
export type AccountType = "cash" | "bank" | "card";
export type TransactionType = "income" | "expense";
export type IncomeKind = "salary" | "other";
export type SpendingPeriod = "daily" | "weekly" | "monthly";

export const CATEGORY_NAME_MAX = 24;

export const SAVINGS_KINDS = ["salary_split", "deposit", "withdraw"] as const;
export type SavingsKind = (typeof SAVINGS_KINDS)[number];

export interface Account {
  id: string;
  type: AccountType;
  currency: Currency;
  balance: number;
  /** Free text typed by the user (1 to 24 characters after trimming), or null for the translated default of the type. */
  name: string | null;
}

export const ACCOUNT_NAME_MAX = 24;

export interface Category {
  id: string;
  /** Free text typed by the user: 1 to 24 characters after trimming, unique ignoring case. */
  name: string;
  icon: CategoryIconKey;
  color: CategoryColorKey;
  /** Dinars, greater than 0, or null for no budget. */
  monthlyBudget: number | null;
}

export type CategoryInput = Omit<Category, "id">;

export interface Transaction {
  id: string;
  type: TransactionType;
  /** Always positive, in the account's currency. For a split salary this is the full salary. */
  amount: number;
  accountId: string;
  /** ISO 8601 */
  date: string;
  note: string;
  /** Expenses only; income is always null. */
  categoryId: string | null;
  /** Income only (null for expenses). Only a "salary" is split with the savings. */
  incomeKind: IncomeKind | null;
  /** The part of `amount` that went to the savings instead of the account (account currency). */
  savingsShare: number;
}

/** One movement of the savings pocket, which lives apart from the accounts. */
export interface SavingsEntry {
  id: string;
  kind: SavingsKind;
  /** Always positive, in dinars. */
  amountDZD: number;
  /** deposit / withdraw: the account involved. salary_split: null. */
  accountId: string | null;
  /** deposit / withdraw: the same movement in the account's currency, exactly as applied. */
  accountAmount: number | null;
  /** salary_split: the salary transaction it came from. Otherwise null. */
  txId: string | null;
  note: string;
  /** ISO 8601 */
  date: string;
}

export interface Settings {
  /** The main currency shown everywhere (what the "DZD" amounts are displayed in). */
  mainCurrency: MainCurrency;
  /** Main-currency units per 1 US dollar. */
  usdRate: number;
  /** Share of each new salary that goes to the savings: a whole number from 0 to 100. */
  savingsPct: number;
  /** ISO 8601 of the last successful export, or null when there was none yet. */
  lastBackupAt: string | null;
}

export interface AppData {
  version: 4;
  accounts: Account[];
  transactions: Transaction[];
  categories: Category[];
  savings: SavingsEntry[];
  settings: Settings;
}
