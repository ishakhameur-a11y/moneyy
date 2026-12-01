"use client";

import { useRef, useState, type FormEvent } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { Chip } from "@/components/Chip";
import { SegmentedControl } from "@/components/SegmentedControl";
import { ACCOUNT_TYPES } from "@/lib/accountIcons";
import { ACCOUNT_NAME_MAX, type AccountType, type Currency } from "@/lib/types";
import { parseOptionalAmount } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useStore, type AccountResult } from "@/lib/store";
import { SheetHeader } from "./SheetHeader";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";
const inputClass = `w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-brand-100 placeholder:text-brand-100/40 ${focusRing}`;

export function AccountCreateSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t } = useI18n();

  return (
    <BottomSheet open={open} onClose={onClose} label={t("settings.accounts.newTitle")}>
      <CreateForm onClose={onClose} />
    </BottomSheet>
  );
}

function CreateForm({ onClose }: { onClose: () => void }) {
  const { t } = useI18n();
  const { addAccount, currencyLabel } = useStore();

  const [type, setType] = useState<AccountType>("cash");
  const [currency, setCurrency] = useState<Currency>("DZD");
  const [name, setName] = useState("");
  const [balanceText, setBalanceText] = useState("");
  const [error, setError] = useState<Extract<AccountResult, { ok: false }>["error"] | null>(null);
  const submitted = useRef(false);

  const balance = parseOptionalAmount(balanceText);
  const balanceInvalid = balance === null;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The sheet stays mounted while it slides away: ignore a second tap.
    if (submitted.current) return;
    if (balance === null) {
      setError("invalidBalance");
      return;
    }
    const result = addAccount({ type, currency, name, openingBalance: balance });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    submitted.current = true;
    onClose();
  }

  const nameError = error === "tooLong" || error === "duplicate" || error === "needsName";

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <SheetHeader title={t("settings.accounts.newTitle")} onClose={onClose} />

      <div>
        <p aria-hidden className="mb-2 text-sm font-medium text-brand-100/70">
          {t("settings.accounts.type")}
        </p>
        <div role="group" aria-label={t("settings.accounts.type")} className="flex flex-wrap gap-2">
          {ACCOUNT_TYPES.map((value) => (
            <Chip
              key={value}
              selected={value === type}
              onClick={() => {
                setType(value);
                setError(null);
              }}
            >
              {t(`accounts.${value}`)}
            </Chip>
          ))}
        </div>
      </div>

      <div>
        <p aria-hidden className="mb-2 text-sm font-medium text-brand-100/70">
          {t("settings.accounts.currency")}
        </p>
        <SegmentedControl
          label={t("settings.accounts.currency")}
          value={currency}
          options={[
            { value: "DZD", label: currencyLabel("DZD") },
            { value: "USD", label: currencyLabel("USD") },
          ]}
          onChange={setCurrency}
        />
      </div>

      <div>
        <input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          maxLength={ACCOUNT_NAME_MAX}
          autoComplete="off"
          placeholder={t("settings.accounts.name")}
          aria-label={t("settings.accounts.name")}
          aria-invalid={nameError}
          className={inputClass}
        />
        {nameError ? (
          <p role="alert" className="mt-2 text-xs text-loss">
            {t(`settings.accounts.errors.${error}`)}
          </p>
        ) : (
          <p className="mt-2 text-xs text-brand-100/55">{t("settings.accounts.nameHint")}</p>
        )}
      </div>

      <div>
        <input
          value={balanceText}
          onChange={(event) => {
            setBalanceText(event.target.value);
            setError(null);
          }}
          inputMode="decimal"
          autoComplete="off"
          dir="ltr"
          placeholder={t("settings.accounts.opening")}
          aria-label={t("settings.accounts.opening")}
          aria-invalid={balanceInvalid || error === "invalidBalance"}
          className={inputClass}
        />
        {balanceInvalid || error === "invalidBalance" ? (
          <p role="alert" className="mt-2 text-xs text-loss">
            {t("settings.accounts.errors.invalidBalance")}
          </p>
        ) : (
          <p className="mt-2 text-xs text-brand-100/55">{t("settings.accounts.openingHint")}</p>
        )}
      </div>

      <button
        type="submit"
        disabled={balanceInvalid}
        className={`w-full rounded-2xl bg-brand-500 py-3.5 text-base font-semibold text-white shadow-glow transition-opacity disabled:opacity-40 disabled:shadow-none ${focusRing}`}
      >
        {t("settings.accounts.create")}
      </button>
    </form>
  );
}
