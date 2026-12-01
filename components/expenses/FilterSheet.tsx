"use client";

import { X } from "lucide-react";
import { BottomSheet } from "@/components/BottomSheet";
import { Chip } from "@/components/Chip";
import { SegmentedControl } from "@/components/SegmentedControl";
import { CATEGORY_COLORS } from "@/lib/categoryColors";
import {
  ALL,
  DEFAULT_FILTERS,
  NO_CATEGORY,
  countActiveFilters,
  type TransactionFilters,
} from "@/lib/filters";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface FilterSheetProps {
  open: boolean;
  onClose: () => void;
  filters: TransactionFilters;
  onChange: (filters: TransactionFilters) => void;
}

export function FilterSheet({ open, onClose, filters, onChange }: FilterSheetProps) {
  const { t } = useI18n();
  const { data } = useStore();
  const activeCount = countActiveFilters(filters);

  return (
    <BottomSheet open={open} onClose={onClose} label={t("filters.title")}>
      <div className="space-y-5">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-brand-100">{t("filters.title")}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t("common.close")}
            className={`grid size-9 place-items-center rounded-full bg-white/10 text-brand-100 ${focusRing}`}
          >
            <X className="size-5" strokeWidth={1.75} aria-hidden />
          </button>
        </div>

        <div>
          <p aria-hidden className="mb-2 text-sm font-medium text-brand-100/70">
            {t("filters.type")}
          </p>
          <SegmentedControl
            label={t("filters.type")}
            value={filters.type}
            onChange={(type) => onChange({ ...filters, type })}
            options={[
              { value: ALL, label: t("filters.all") },
              { value: "income", label: t("tx.income") },
              { value: "expense", label: t("tx.expense") },
            ]}
          />
        </div>

        <div>
          <p aria-hidden className="mb-2 text-sm font-medium text-brand-100/70">
            {t("filters.category")}
          </p>
          <div role="group" aria-label={t("filters.category")} className="flex flex-wrap gap-2">
            <Chip
              selected={filters.categoryId === ALL}
              onClick={() => onChange({ ...filters, categoryId: ALL })}
            >
              {t("filters.all")}
            </Chip>
            {data.categories.map((category) => (
              <Chip
                key={category.id}
                selected={filters.categoryId === category.id}
                onClick={() => onChange({ ...filters, categoryId: category.id })}
                dotColor={CATEGORY_COLORS[category.color]}
              >
                {category.name}
              </Chip>
            ))}
            <Chip
              selected={filters.categoryId === NO_CATEGORY}
              onClick={() => onChange({ ...filters, categoryId: NO_CATEGORY })}
            >
              {t("categories.uncategorized")}
            </Chip>
          </div>
        </div>

        <div>
          <p aria-hidden className="mb-2 text-sm font-medium text-brand-100/70">
            {t("filters.account")}
          </p>
          <div role="group" aria-label={t("filters.account")} className="flex flex-wrap gap-2">
            <Chip
              selected={filters.accountId === ALL}
              onClick={() => onChange({ ...filters, accountId: ALL })}
            >
              {t("filters.all")}
            </Chip>
            {data.accounts.map((account) => (
              <Chip
                key={account.id}
                selected={filters.accountId === account.id}
                onClick={() => onChange({ ...filters, accountId: account.id })}
              >
                {accountName(account, t)}
              </Chip>
            ))}
          </div>
        </div>

        <button
          type="button"
          onClick={() => onChange(DEFAULT_FILTERS)}
          disabled={activeCount === 0}
          className={`w-full rounded-2xl bg-white/10 py-3 text-sm font-medium text-brand-100 transition-opacity disabled:opacity-40 ${focusRing}`}
        >
          {t("filters.clear")}
        </button>
      </div>
    </BottomSheet>
  );
}
