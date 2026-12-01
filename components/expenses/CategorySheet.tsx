"use client";

import { Check, Trash2, X } from "lucide-react";
import { useId, useState, type FormEvent } from "react";
import { accountName } from "@/lib/accounts";
import { BottomSheet } from "@/components/BottomSheet";
import { CategoryBadge } from "@/components/CategoryBadge";
import { categoryNameError } from "@/lib/calc";
import { CATEGORY_COLOR_KEYS, CATEGORY_COLORS, type CategoryColorKey } from "@/lib/categoryColors";
import { CATEGORY_ICON_KEYS, CATEGORY_ICONS, type CategoryIconKey } from "@/lib/categoryIcons";
import { parseAmount } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import { CATEGORY_NAME_MAX, type Category } from "@/lib/types";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface CategorySheetProps {
  /** null = create a new category. */
  category: Category | null;
  open: boolean;
  onClose: () => void;
}

export function CategorySheet({ category, open, onClose }: CategorySheetProps) {
  const { t } = useI18n();

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      label={category ? t("categories.edit") : t("categories.new")}
    >
      <CategoryForm category={category} onClose={onClose} />
    </BottomSheet>
  );
}

function CategoryForm({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const { t } = useI18n();
  const { data, addCategory, updateCategory, deleteCategory, currencyLabel } = useStore();
  const nameId = useId();
  const budgetId = useId();

  const [name, setName] = useState(category?.name ?? "");
  const [icon, setIcon] = useState<CategoryIconKey>(category?.icon ?? "other");
  const [color, setColor] = useState<CategoryColorKey>(category?.color ?? "blue");
  const [budgetText, setBudgetText] = useState(
    category?.monthlyBudget != null ? String(category.monthlyBudget) : "",
  );
  const [touched, setTouched] = useState(false);
  const [withdrawNow, setWithdrawNow] = useState(false);
  const [withdrawAccountId, setWithdrawAccountId] = useState(data.accounts[0]?.id ?? "");
  const [confirming, setConfirming] = useState(false);

  const nameError = categoryNameError(data.categories, name, category?.id);
  const budgetEntered = budgetText.trim() !== "";
  const budget = budgetEntered ? parseAmount(budgetText) : null;
  const budgetInvalid = budgetEntered && budget === null;
  const canSave = nameError === null && !budgetInvalid;

  const nameMessage =
    nameError === "duplicate"
      ? t("categories.errors.duplicate")
      : nameError === "tooLong"
        ? t("categories.errors.tooLong")
        : nameError === "empty" && touched
          ? t("categories.errors.empty")
          : null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!canSave) return;
    const input = { name, icon, color, monthlyBudget: budget };
    const withdrawFrom = !category && withdrawNow && budget !== null ? withdrawAccountId : null;
    const result = category ? updateCategory(category.id, input) : addCategory(input, withdrawFrom);
    if (result.ok) onClose();
  }

  function handleDelete() {
    if (!category) return;
    deleteCategory(category.id);
    onClose();
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-brand-100">
          {category ? t("categories.edit") : t("categories.new")}
        </h2>
        <button
          type="button"
          onClick={onClose}
          aria-label={t("common.close")}
          className={`grid size-9 place-items-center rounded-full bg-white/10 text-brand-100 ${focusRing}`}
        >
          <X className="size-5" strokeWidth={1.75} aria-hidden />
        </button>
      </div>

      <div className="flex items-center gap-3 rounded-2xl bg-black/20 p-3">
        <CategoryBadge icon={icon} color={color} />
        <span
          className={`min-w-0 flex-1 truncate text-sm font-medium ${
            name.trim() ? "text-brand-100" : "text-brand-100/40"
          }`}
        >
          {name.trim() || t("categories.name")}
        </span>
      </div>

      <div>
        <label htmlFor={nameId} className="mb-2 block text-sm font-medium text-brand-100/70">
          {t("categories.name")}
        </label>
        <input
          id={nameId}
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setTouched(true);
          }}
          maxLength={CATEGORY_NAME_MAX}
          autoComplete="off"
          aria-invalid={nameMessage !== null}
          aria-describedby={nameMessage ? `${nameId}-error` : undefined}
          className={`w-full rounded-2xl border bg-white/5 px-4 py-3 text-sm text-brand-100 placeholder:text-brand-100/40 ${focusRing} ${
            nameMessage ? "border-loss/60" : "border-white/10"
          }`}
        />
        {nameMessage && (
          <p id={`${nameId}-error`} role="alert" className="mt-2 text-sm text-loss">
            {nameMessage}
          </p>
        )}
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-brand-100/70">{t("categories.icon")}</p>
        <div role="group" aria-label={t("categories.icon")} className="grid grid-cols-6 gap-2">
          {CATEGORY_ICON_KEYS.map((key) => {
            const Icon = CATEGORY_ICONS[key];
            const selected = key === icon;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                aria-label={t(`icons.${key}`)}
                onClick={() => setIcon(key)}
                className={`grid aspect-square place-items-center rounded-xl border transition-colors ${focusRing} ${
                  selected
                    ? "border-transparent bg-brand-500 text-white shadow-glow"
                    : "border-white/10 bg-white/5 text-brand-100/80"
                }`}
              >
                <Icon className="size-5" strokeWidth={1.75} aria-hidden />
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <p className="mb-2 text-sm font-medium text-brand-100/70">{t("categories.color")}</p>
        <div role="group" aria-label={t("categories.color")} className="grid grid-cols-8 gap-2">
          {CATEGORY_COLOR_KEYS.map((key) => {
            const selected = key === color;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={selected}
                aria-label={t(`colors.${key}`)}
                onClick={() => setColor(key)}
                style={{ backgroundColor: CATEGORY_COLORS[key] }}
                className={`grid aspect-square w-full place-items-center rounded-full text-canvas ${focusRing} ${
                  selected ? "ring-2 ring-brand-100 ring-offset-2 ring-offset-canvas" : ""
                }`}
              >
                {selected && <Check className="size-4" strokeWidth={2.5} aria-hidden />}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center justify-between gap-3">
          <label htmlFor={budgetId} className="text-sm font-medium text-brand-100/70">
            {t("categories.budget")}
          </label>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-brand-100/80">
            {currencyLabel("DZD")}
          </span>
        </div>
        <input
          id={budgetId}
          value={budgetText}
          onChange={(event) => setBudgetText(event.target.value)}
          inputMode="decimal"
          autoComplete="off"
          dir="ltr"
          placeholder="0"
          aria-invalid={budgetInvalid}
          className={`w-full rounded-2xl border bg-white/5 px-4 py-3 text-start text-sm text-brand-100 placeholder:text-brand-100/40 ${focusRing} ${
            budgetInvalid ? "border-loss/60" : "border-white/10"
          }`}
        />
        {budgetInvalid && (
          <p role="alert" className="mt-2 text-sm text-loss">
            {t("categories.errors.budget")}
          </p>
        )}
      </div>

      {!category && budget !== null && (
        <div className="rounded-2xl bg-black/20 p-3">
          <button
            type="button"
            role="switch"
            aria-checked={withdrawNow}
            onClick={() => setWithdrawNow((value) => !value)}
            className={`flex w-full items-center justify-between gap-3 text-start ${focusRing}`}
          >
            <span className="min-w-0">
              <span className="block text-sm font-medium text-brand-100">
                {t("categories.withdraw.title")}
              </span>
              <span className="block text-xs text-brand-100/55">{t("categories.withdraw.hint")}</span>
            </span>
            <span
              aria-hidden
              className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                withdrawNow ? "bg-brand-500" : "bg-white/15"
              }`}
            >
              <span
                className={`absolute top-0.5 size-5 rounded-full bg-white transition-all ${
                  withdrawNow ? "start-[22px]" : "start-0.5"
                }`}
              />
            </span>
          </button>

          {withdrawNow && (
            <div className="mt-3">
              <label
                htmlFor={`${budgetId}-from`}
                className="mb-2 block text-xs font-medium text-brand-100/70"
              >
                {t("categories.withdraw.from")}
              </label>
              <select
                id={`${budgetId}-from`}
                value={withdrawAccountId}
                onChange={(event) => setWithdrawAccountId(event.target.value)}
                className={`w-full rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-sm text-brand-100 ${focusRing}`}
              >
                {data.accounts.map((account) => (
                  <option key={account.id} value={account.id} className="bg-canvas text-brand-100">
                    {accountName(account, t)} ({currencyLabel(account.currency)})
                  </option>
                ))}
              </select>
            </div>
          )}
        </div>
      )}

      {confirming && category ? (
        <div className="rounded-2xl border border-loss/30 bg-loss/10 p-4">
          <p className="text-sm font-semibold text-brand-100">{t("categories.deleteConfirm")}</p>
          <p className="mt-1 text-sm text-brand-100/70">{t("categories.deleteHint")}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setConfirming(false)}
              className={`rounded-xl bg-white/10 py-3 text-sm font-medium text-brand-100 ${focusRing}`}
            >
              {t("common.cancel")}
            </button>
            <button
              type="button"
              onClick={handleDelete}
              className={`rounded-xl bg-loss py-3 text-sm font-semibold text-canvas ${focusRing}`}
            >
              {t("common.confirmDelete")}
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          <button
            type="submit"
            disabled={!canSave}
            className={`w-full rounded-2xl bg-brand-500 py-3.5 text-base font-semibold text-white shadow-glow transition-opacity disabled:opacity-40 disabled:shadow-none ${focusRing}`}
          >
            {t("common.save")}
          </button>
          {category && (
            <button
              type="button"
              onClick={() => setConfirming(true)}
              className={`inline-flex w-full items-center justify-center gap-2 rounded-2xl border border-loss/30 py-3 text-sm font-medium text-loss ${focusRing}`}
            >
              <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
              {t("categories.delete")}
            </button>
          )}
        </div>
      )}
    </form>
  );
}
