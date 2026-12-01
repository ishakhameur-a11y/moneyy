"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import {
  accountNameError,
  addAccountToData,
  addCategoryToData,
  applyDeposit,
  applyTransaction,
  applyWithdraw,
  canDeleteAccount,
  categoryNameError,
  categorySpentDZD,
  fromDZD,
  monthTotalsDZD,
  removeAccountFromData,
  removeCategoryFromData,
  renameAccountInData,
  removeSavingsEntry,
  removeTransaction,
  round2,
  savingsBalance,
  savingsMonthDelta,
  totalDZD,
  updateCategoryInData,
  isValidUsdRate,
  withBackupDone,
  withMainCurrency,
  withSavingsPct,
  withUsdRate,
  type AccountNameError,
  type CategoryNameError,
  type DeleteAccountBlock,
} from "./calc";
import { accountName } from "./accounts";
import { fillTemplate, setActiveMainCurrency } from "./format";
import { useI18n } from "./i18n/provider";
import { createDefaultData, loadData, saveBeforeImport, saveData } from "./storage";
import type {
  AccountType,
  AppData,
  CategoryInput,
  Currency,
  IncomeKind,
  MainCurrency,
  TransactionType,
} from "./types";

export interface NewTransaction {
  type: TransactionType;
  amount: number;
  accountId: string;
  note: string;
  /** Used for expenses only; ignored for income. */
  categoryId?: string | null;
  /** Income only: a "salary" (the default) is split with the savings, "other" goes to the account in full. */
  incomeKind?: IncomeKind;
}

export type CategoryResult = { ok: true } | { ok: false; error: CategoryNameError };

export interface SavingsMoveInput {
  accountId: string;
  /** In dinars, whatever the account's currency is. */
  amountDZD: number;
  note: string;
}

export type SavingsResult = { ok: true } | { ok: false; error: "invalid" | "exceeds" };

export interface NewAccountInput {
  type: AccountType;
  currency: Currency;
  /** Empty means the default name of the type. */
  name: string;
  /** At least 0. */
  openingBalance: number;
}

export type AccountResult =
  | { ok: true }
  | { ok: false; error: AccountNameError | "invalidBalance" };

export type DeleteAccountResult = { ok: true } | { ok: false; reason: DeleteAccountBlock };

interface StoreValue {
  /** True once the saved data has been read from the device. */
  ready: boolean;
  data: AppData;
  totalDZD: number;
  monthIncomeDZD: number;
  monthExpenseDZD: number;
  addTransaction: (input: NewTransaction) => void;
  /** Removes the transaction and gives its effect back to the account balance. */
  deleteTransaction: (id: string) => void;
  /**
   * With `withdrawFromAccountId` and a budget, the budget is also taken out of that account right
   * away, as an expense with no category.
   */
  addCategory: (input: CategoryInput, withdrawFromAccountId?: string | null) => CategoryResult;
  updateCategory: (id: string, input: CategoryInput) => CategoryResult;
  /** Its transactions stay, with no category. */
  deleteCategory: (id: string) => void;
  /** This month's expenses of the category (null = no category), in dinars. */
  categorySpentThisMonthDZD: (categoryId: string | null) => number;
  /** The savings pocket (apart from the accounts), in dinars. */
  savingsBalanceDZD: number;
  /** This month's net savings movement, in dinars. */
  savingsMonthDeltaDZD: number;
  /** Takes the amount from an account into the savings. */
  depositToSavings: (input: SavingsMoveInput) => SavingsResult;
  /** Takes the amount from the savings into an account; refused above the savings balance. */
  withdrawFromSavings: (input: SavingsMoveInput) => SavingsResult;
  /** Deposits and withdrawals only: a split salary goes with its salary. */
  deleteSavingsEntry: (id: string) => void;
  /** 0 to 100. Applies to salaries added afterwards. */
  setSavingsPct: (pct: number) => void;
  /** Creates an account with an opening balance (not a transaction). */
  addAccount: (input: NewAccountInput) => AccountResult;
  /** An empty name goes back to the default name of the type. */
  renameAccount: (id: string, name: string) => AccountResult;
  /** Refused when the account has transactions or savings movements, or is the last one. */
  deleteAccount: (id: string) => DeleteAccountResult;
  /** Dinars per dollar, 1 to 10000. Returns false when refused. */
  setUsdRate: (rate: number) => boolean;
  /** Switches the currency every amount is shown in (amounts are not converted). */
  setMainCurrency: (currency: MainCurrency) => void;
  /** The short label of a currency ("DZD" is the main currency, so it follows the setting). */
  currencyLabel: (currency: Currency) => string;
  /** Replaces everything (after an import). The previous data is kept in one backup slot. */
  replaceAllData: (data: AppData) => void;
  /** Back to the defaults. */
  resetAllData: () => void;
  /** Call after a successful export. */
  markBackupDone: () => void;
}

const StoreContext = createContext<StoreValue | null>(null);

// Not crypto.randomUUID: it only exists on secure origins (not on http://<lan-ip> in dev).
function createId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const { t } = useI18n();
  // The names on screen depend on the language, and so does what counts as a repeated name.
  const tRef = useRef(t);
  tRef.current = t;
  // Start from the defaults so the server and the first client render match;
  // the saved data is read after mount.
  const [data, setData] = useState<AppData>(createDefaultData);
  const [ready, setReady] = useState(false);
  const latest = useRef(data);

  useEffect(() => {
    const loaded = loadData();
    latest.current = loaded;
    setData(loaded);
    setReady(true);
  }, []);

  // Applies a change to the newest data, then keeps it in memory and on the device.
  const commit = useCallback((next: AppData) => {
    if (next === latest.current) return;
    latest.current = next;
    setData(next);
    saveData(next);
  }, []);

  const addTransaction = useCallback(
    (input: NewTransaction) => {
      commit(
        applyTransaction(
          latest.current,
          {
            id: createId(),
            type: input.type,
            amount: input.amount,
            accountId: input.accountId,
            date: new Date().toISOString(),
            note: input.note.trim(),
            categoryId: input.categoryId ?? null,
            incomeKind: input.type === "income" ? (input.incomeKind ?? "salary") : null,
            savingsShare: 0,
          },
          createId(),
        ),
      );
    },
    [commit],
  );

  const deleteTransaction = useCallback(
    (id: string) => commit(removeTransaction(latest.current, id)),
    [commit],
  );

  const addCategory = useCallback(
    (input: CategoryInput, withdrawFromAccountId?: string | null): CategoryResult => {
      const error = categoryNameError(latest.current.categories, input.name);
      if (error) return { ok: false, error };
      let next = addCategoryToData(latest.current, { id: createId(), ...input });

      const account = withdrawFromAccountId
        ? next.accounts.find((item) => item.id === withdrawFromAccountId)
        : undefined;
      if (account && input.monthlyBudget !== null && input.monthlyBudget > 0) {
        next = applyTransaction(
          next,
          {
            id: createId(),
            type: "expense",
            amount: fromDZD(input.monthlyBudget, account.currency, next.settings.usdRate),
            accountId: account.id,
            date: new Date().toISOString(),
            note: fillTemplate(tRef.current("categories.withdraw.note"), { name: input.name.trim() }),
            categoryId: null,
            incomeKind: null,
            savingsShare: 0,
          },
          createId(),
        );
      }

      commit(next);
      return { ok: true };
    },
    [commit],
  );

  const updateCategory = useCallback(
    (id: string, input: CategoryInput): CategoryResult => {
      const error = categoryNameError(latest.current.categories, input.name, id);
      if (error) return { ok: false, error };
      commit(updateCategoryInData(latest.current, id, input));
      return { ok: true };
    },
    [commit],
  );

  const deleteCategory = useCallback(
    (id: string) => commit(removeCategoryFromData(latest.current, id)),
    [commit],
  );

  const depositToSavings = useCallback(
    (input: SavingsMoveInput): SavingsResult => {
      const next = applyDeposit(latest.current, {
        id: createId(),
        accountId: input.accountId,
        amountDZD: input.amountDZD,
        note: input.note,
        date: new Date().toISOString(),
      });
      if (next === latest.current) return { ok: false, error: "invalid" };
      commit(next);
      return { ok: true };
    },
    [commit],
  );

  const withdrawFromSavings = useCallback(
    (input: SavingsMoveInput): SavingsResult => {
      const valid = Number.isFinite(input.amountDZD) && input.amountDZD > 0;
      if (valid && round2(input.amountDZD) > savingsBalance(latest.current.savings)) {
        return { ok: false, error: "exceeds" };
      }
      const next = applyWithdraw(latest.current, {
        id: createId(),
        accountId: input.accountId,
        amountDZD: input.amountDZD,
        note: input.note,
        date: new Date().toISOString(),
      });
      if (next === latest.current) return { ok: false, error: "invalid" };
      commit(next);
      return { ok: true };
    },
    [commit],
  );

  const deleteSavingsEntry = useCallback(
    (id: string) => commit(removeSavingsEntry(latest.current, id)),
    [commit],
  );

  const setSavingsPct = useCallback(
    (pct: number) => commit(withSavingsPct(latest.current, pct)),
    [commit],
  );

  const addAccount = useCallback(
    (input: NewAccountInput): AccountResult => {
      if (!Number.isFinite(input.openingBalance) || input.openingBalance < 0) {
        return { ok: false, error: "invalidBalance" };
      }
      const label = (account: Parameters<typeof accountName>[0]) => accountName(account, tRef.current);
      const error = accountNameError(latest.current.accounts, input.type, input.name, label);
      if (error) return { ok: false, error };
      commit(
        addAccountToData(
          latest.current,
          {
            id: createId(),
            type: input.type,
            currency: input.currency,
            name: input.name,
            openingBalance: input.openingBalance,
          },
          label,
        ),
      );
      return { ok: true };
    },
    [commit],
  );

  const renameAccount = useCallback(
    (id: string, name: string): AccountResult => {
      const account = latest.current.accounts.find((item) => item.id === id);
      if (!account) return { ok: true };
      const label = (item: Parameters<typeof accountName>[0]) => accountName(item, tRef.current);
      const error = accountNameError(latest.current.accounts, account.type, name, label, id);
      if (error) return { ok: false, error };
      commit(renameAccountInData(latest.current, id, name, label));
      return { ok: true };
    },
    [commit],
  );

  const deleteAccount = useCallback(
    (id: string): DeleteAccountResult => {
      const check = canDeleteAccount(latest.current, id);
      if (!check.ok) return check;
      commit(removeAccountFromData(latest.current, id));
      return { ok: true };
    },
    [commit],
  );

  const setUsdRate = useCallback(
    (rate: number): boolean => {
      if (!isValidUsdRate(rate)) return false;
      commit(withUsdRate(latest.current, rate));
      return true;
    },
    [commit],
  );

  const setMainCurrency = useCallback(
    (currency: MainCurrency) => commit(withMainCurrency(latest.current, currency)),
    [commit],
  );

  const replaceAllData = useCallback(
    (next: AppData) => {
      saveBeforeImport(latest.current);
      // A fresh object, so commit never mistakes it for "nothing changed".
      commit({ ...next });
    },
    [commit],
  );

  const resetAllData = useCallback(() => commit(createDefaultData()), [commit]);

  const markBackupDone = useCallback(
    () => commit(withBackupDone(latest.current, new Date())),
    [commit],
  );

  // Before the children render, so every amount they format already uses the saved currency.
  setActiveMainCurrency(data.settings.mainCurrency);

  const value = useMemo<StoreValue>(() => {
    const month = monthTotalsDZD(data, new Date());
    return {
      ready,
      data,
      totalDZD: totalDZD(data.accounts, data.settings.usdRate),
      monthIncomeDZD: month.income,
      monthExpenseDZD: month.expense,
      addTransaction,
      deleteTransaction,
      addCategory,
      updateCategory,
      deleteCategory,
      categorySpentThisMonthDZD: (categoryId) => categorySpentDZD(data, categoryId, new Date()),
      savingsBalanceDZD: savingsBalance(data.savings),
      savingsMonthDeltaDZD: savingsMonthDelta(data.savings, new Date()),
      depositToSavings,
      withdrawFromSavings,
      deleteSavingsEntry,
      setSavingsPct,
      addAccount,
      renameAccount,
      deleteAccount,
      setUsdRate,
      setMainCurrency,
      currencyLabel: (currency) =>
        tRef.current(`currency.${currency === "DZD" ? data.settings.mainCurrency : currency}`),
      replaceAllData,
      resetAllData,
      markBackupDone,
    };
  }, [
    data,
    ready,
    addTransaction,
    deleteTransaction,
    addCategory,
    updateCategory,
    deleteCategory,
    depositToSavings,
    withdrawFromSavings,
    deleteSavingsEntry,
    setSavingsPct,
    addAccount,
    renameAccount,
    deleteAccount,
    setUsdRate,
    setMainCurrency,
    t,
    replaceAllData,
    resetAllData,
    markBackupDone,
  ]);

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): StoreValue {
  const context = useContext(StoreContext);
  if (!context) throw new Error("useStore must be used inside <StoreProvider>");
  return context;
}
