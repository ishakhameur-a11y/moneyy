"use client";

import { X } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { Chip } from "@/components/Chip";
import { fromDZD, round2 } from "@/lib/calc";
import { fillTemplate, formatMoney, parseAmount } from "@/lib/format";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

type Mode = "deposit" | "withdraw";

interface SavingsMoveSheetProps {
  /** null = closed. */
  mode: Mode | null;
  onClose: () => void;
}

export function SavingsMoveSheet({ mode, onClose }: SavingsMoveSheetProps) {
  const { t } = useI18n();

  return (
    <BottomSheet
      open={mode !== null}
      onClose={onClose}
      label={mode === "withdraw" ? t("savings.move.withdrawTitle") : t("savings.move.depositTitle")}
    >
      {mode && <MoveForm mode={mode} onClose={onClose} />}
    </BottomSheet>
  );
}

function MoveForm({ mode, onClose }: { mode: Mode; onClose: () => void }) {
  const { t, language } = useI18n();
  const { data, savingsBalanceDZD, depositToSavings, withdrawFromSavings, currencyLabel } = useStore();

  const [amountText, setAmountText] = useState("");
  const [accountId, setAccountId] = useState(data.accounts[0]?.id ?? "");
  const [note, setNote] = useState("");
  const submitted = useRef(false);

  const amount = parseAmount(amountText);
  const account = data.accounts.find((item) => item.id === accountId);
  const exceeds = mode === "withdraw" && amount !== null && round2(amount) > savingsBalanceDZD;
  const canSave = amount !== null && !exceeds && account !== undefined;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    // The sheet stays mounted while it slides away: ignore a second tap.
    if (amount === null || !account || !canSave || submitted.current) return;
    const input = { accountId: account.id, amountDZD: amount, note };
    const result = mode === "deposit" ? depositToSavings(input) : withdrawFromSavings(input);
    if (!result.ok) return;
    submitted.current = true;
    onClose();
  }

  const title = mode === "deposit" ? t("savings.move.depositTitle") : t("savings.move.withdrawTitle");

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-semibold text-brand-100">{title}</h2>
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
        <div className="flex items-center justify-between gap-3">
          <span aria-hidden className="text-sm font-medium text-brand-100/70">
            {t("tx.amount")}
          </span>
          <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-brand-100/80">
            {currencyLabel("DZD")}
          </span>
        </div>
        <input
          value={amountText}
          onChange={(event) => setAmountText(event.target.value)}
          inputMode="decimal"
          autoComplete="off"
          dir="ltr"
          placeholder="0"
          aria-label={t("tx.amount")}
          aria-invalid={(amountText !== "" && amount === null) || exceeds}
          className={`mt-2 w-full rounded-2xl bg-transparent py-2 text-center text-5xl font-bold text-brand-100 placeholder:text-brand-100/25 ${focusRing}`}
        />
        <div className="mt-1 min-h-5 text-center text-sm text-brand-100/60">
          {mode === "withdraw" && (
            <p>
              {fillTemplate(t("savings.move.available"), {
                amount: formatMoney(savingsBalanceDZD, "DZD", language),
              })}
            </p>
          )}
          {account?.currency === "USD" && amount !== null && (
            <p role="status">
              {fillTemplate(t("savings.move.approx"), {
                amount: formatMoney(fromDZD(amount, "USD", data.settings.usdRate), "USD", language),
              })}
            </p>
          )}
          {exceeds && (
            <p role="alert" className="text-loss">
              {t("savings.errors.exceeds")}
            </p>
          )}
        </div>
      </div>

      <div>
        <p aria-hidden className="mb-2 text-sm font-medium text-brand-100/70">
          {mode === "deposit" ? t("savings.move.from") : t("savings.move.to")}
        </p>
        <div
          role="group"
          aria-label={mode === "deposit" ? t("savings.move.from") : t("savings.move.to")}
          className="flex flex-wrap gap-2"
        >
          {data.accounts.map((item) => (
            <Chip key={item.id} selected={item.id === accountId} onClick={() => setAccountId(item.id)}>
              {accountName(item, t)}
            </Chip>
          ))}
        </div>
      </div>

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
        disabled={!canSave}
        className={`w-full rounded-2xl bg-brand-500 py-3.5 text-base font-semibold text-white shadow-glow transition-opacity disabled:opacity-40 disabled:shadow-none ${focusRing}`}
      >
        {t("common.save")}
      </button>
    </form>
  );
}
