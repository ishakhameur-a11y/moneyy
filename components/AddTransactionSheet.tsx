"use client";

import { X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { Chip } from "@/components/Chip";
import { SegmentedControl } from "@/components/SegmentedControl";
import { CATEGORY_COLORS } from "@/lib/categoryColors";
import { round2, splitSalary, toDZD } from "@/lib/calc";
import { fillTemplate, formatMoney, parseAmount } from "@/lib/format";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import type { IncomeKind, TransactionType } from "@/lib/types";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

const TYPES: readonly TransactionType[] = ["expense", "income"];

interface AddTransactionSheetProps {
  open: boolean;
  onClose: () => void;
}

export function AddTransactionSheet({ open, onClose }: AddTransactionSheetProps) {
  const { t } = useI18n();

  return (
    <BottomSheet open={open} onClose={onClose} label={t("tx.add")}>
      <TransactionForm onClose={onClose} />
    </BottomSheet>
  );
}

function TransactionForm({ onClose }: { onClose: () => void }) {
  const { t, language } = useI18n();
  const { data, addTransaction, categorySpentThisMonthDZD, currencyLabel } = useStore();

  const [type, setType] = useState<TransactionType>("expense");
  const [amountText, setAmountText] = useState("");
  const [accountId, setAccountId] = useState(data.accounts[0]?.id ?? "");
  const [categoryId, setCategoryId] = useState<string | null>(null);
  const [incomeKind, setIncomeKind] = useState<IncomeKind>("salary");
  const [note, setNote] = useState("");
  const submitted = useRef(false);

  const amount = parseAmount(amountText);
  const account = data.accounts.find((item) => item.id === accountId);
  const category =
    type === "expense" && categoryId !== null
      ? data.categories.find((item) => item.id === categoryId)
      : undefined;

  // What is left of the category's monthly budget once this amount is spent (in dinars).
  let budgetNote: { text: string; over: boolean } | null = null;
  if (category && category.monthlyBudget !== null && account) {
    const added = amount === null ? 0 : toDZD(amount, account.currency, data.settings.usdRate);
    const left = round2(category.monthlyBudget - categorySpentThisMonthDZD(category.id) - added);
    budgetNote =
      left >= 0
        ? {
            text: fillTemplate(t("tx.budgetLeft"), { amount: formatMoney(left, "DZD", language) }),
            over: false,
          }
        : {
            text: fillTemplate(t("tx.budgetOver"), { amount: formatMoney(-left, "DZD", language) }),
            over: true,
          };
  }

  // A salary is split with the savings by the current percentage: show where the money goes.
  let splitNote: string | null = null;
  if (type === "income" && incomeKind === "salary" && amount !== null && account) {
    const split = splitSalary(amount, data.settings.savingsPct);
    if (split.savingsShare > 0) {
      splitNote = fillTemplate(t("income.splitPreview"), {
        account: formatMoney(split.accountAmount, account.currency, language),
        savings: formatMoney(
          round2(toDZD(split.savingsShare, account.currency, data.settings.usdRate)),
          "DZD",
          language,
        ),
      });
    }
  }

  function chooseType(value: TransactionType) {
    setType(value);
    if (value === "income") setCategoryId(null);
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The sheet stays mounted while it slides away: ignore a second tap.
    if (amount === null || !account || submitted.current) return;
    submitted.current = true;
    addTransaction({
      type,
      amount,
      accountId: account.id,
      note,
      categoryId: type === "expense" ? categoryId : null,
      incomeKind: type === "income" ? incomeKind : undefined,
    });
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-brand-100">{t("tx.add")}</h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("tx.cancel")}
          className={`grid size-9 place-items-center rounded-full bg-white/10 text-brand-100 ${focusRing}`}
        >
          <X className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <div
        role="group"
        aria-label={t("tx.type")}
        className="grid grid-cols-2 gap-1 rounded-2xl bg-black/25 p-1"
      >
        {TYPES.map((value) => {
          const selected = value === type;
          return (
            <button
              key={value}
              type="button"
              aria-pressed={selected}
              onClick={() => chooseType(value)}
              className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${focusRing} ${
                selected ? "bg-brand-500 text-white shadow-glow" : "text-brand-100/70"
              }`}
            >
              {t(`tx.${value}`)}
            </button>
          );
        })}
      </div>

      <div>
        <div className="flex items-center justify-between gap-3">
          <span aria-hidden className="text-sm font-medium text-brand-100/70">
            {t("tx.amount")}
          </span>
          {account && (
            <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-brand-100/80">
              {currencyLabel(account.currency)}
            </span>
          )}
        </div>
        <input
          value={amountText}
          onChange={(event) => setAmountText(event.target.value)}
          inputMode="decimal"
          autoComplete="off"
          autoFocus
          dir="ltr"
          placeholder="0"
          aria-label={t("tx.amount")}
          aria-invalid={amountText !== "" && amount === null}
          className={`mt-2 w-full rounded-2xl bg-transparent py-2 text-center text-5xl font-bold text-brand-100 placeholder:text-brand-100/25 ${focusRing}`}
        />
      </div>

      <div>
        <p aria-hidden className="mb-2 text-sm font-medium text-brand-100/70">
          {t("tx.account")}
        </p>
        <div role="group" aria-label={t("tx.account")} className="flex flex-wrap gap-2">
          {data.accounts.map((item) => (
            <Chip key={item.id} selected={item.id === accountId} onClick={() => setAccountId(item.id)}>
              {accountName(item, t)}
            </Chip>
          ))}
        </div>
      </div>

      {type === "income" && (
        <div>
          <p aria-hidden className="mb-2 text-sm font-medium text-brand-100/70">
            {t("income.kind.label")}
          </p>
          <SegmentedControl
            label={t("income.kind.label")}
            value={incomeKind}
            onChange={setIncomeKind}
            options={[
              { value: "salary", label: t("income.kind.salary") },
              { value: "other", label: t("income.kind.other") },
            ]}
          />
          {splitNote && (
            <p role="status" className="mt-3 text-sm text-brand-100/70">
              {splitNote}
            </p>
          )}
        </div>
      )}

      {type === "expense" && data.categories.length > 0 && (
        <div>
          <p aria-hidden className="mb-2 text-sm font-medium text-brand-100/70">
            {t("tx.category")}
          </p>
          <div role="group" aria-label={t("tx.category")} className="flex flex-wrap gap-2">
            <Chip selected={categoryId === null} onClick={() => setCategoryId(null)}>
              {t("categories.uncategorized")}
            </Chip>
            {data.categories.map((item) => (
              <Chip
                key={item.id}
                selected={item.id === categoryId}
                onClick={() => setCategoryId(item.id)}
                dotColor={CATEGORY_COLORS[item.color]}
              >
                {item.name}
              </Chip>
            ))}
          </div>
          {budgetNote && (
            <p
              role="status"
              className={`mt-3 text-sm ${budgetNote.over ? "text-warn" : "text-brand-100/70"}`}
            >
              {budgetNote.text}
            </p>
          )}
        </div>
      )}

      <input
        value={note}
        onChange={(event) => setNote(event.target.value)}
        autoComplete="off"
        placeholder={t("tx.note")}
        aria-label={t("tx.note")}
        className={`w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-brand-100 placeholder:text-brand-100/40 ${focusRing}`}
      />

      <button
        type="submit"
        disabled={amount === null}
        className={`w-full rounded-2xl bg-brand-500 py-3.5 text-base font-semibold text-white shadow-glow transition-opacity disabled:opacity-40 disabled:shadow-none ${focusRing}`}
      >
        {t("tx.save")}
      </button>
    </form>
  );
}
