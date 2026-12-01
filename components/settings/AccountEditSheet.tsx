"use client";

import { Trash2 } from "lucide-react";
import { useRef, useState, type FormEvent } from "react";
import { BottomSheet } from "@/components/BottomSheet";
import { ConfirmDeleteBlock } from "@/components/ConfirmDeleteBlock";
import { DetailRow } from "@/components/DetailRow";
import { Money } from "@/components/Money";
import { accountName } from "@/lib/accounts";
import { canDeleteAccount } from "@/lib/calc";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import { ACCOUNT_NAME_MAX } from "@/lib/types";
import { SheetHeader } from "./SheetHeader";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface AccountEditSheetProps {
  open: boolean;
  /** The account being edited (kept while the sheet slides away). */
  accountId: string | null;
  onClose: () => void;
}

export function AccountEditSheet({ open, accountId, onClose }: AccountEditSheetProps) {
  const { t } = useI18n();

  return (
    <BottomSheet open={open} onClose={onClose} label={t("settings.accounts.editTitle")}>
      {accountId && <EditForm accountId={accountId} onClose={onClose} />}
    </BottomSheet>
  );
}

function EditForm({ accountId, onClose }: { accountId: string; onClose: () => void }) {
  const { t } = useI18n();
  const { data, renameAccount, deleteAccount, currencyLabel } = useStore();
  const account = data.accounts.find((item) => item.id === accountId);

  const [name, setName] = useState(account?.name ?? "");
  const [error, setError] = useState<"tooLong" | "duplicate" | "needsName" | null>(null);
  const [confirming, setConfirming] = useState(false);
  const done = useRef(false);

  if (!account) return null;

  const check = canDeleteAccount(data, account.id);
  const unchanged = name.trim() === (account.name ?? "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (done.current || unchanged) return;
    const result = renameAccount(accountId, name);
    if (!result.ok) {
      setError(result.error === "invalidBalance" ? null : result.error);
      return;
    }
    done.current = true;
    onClose();
  }

  function handleDelete() {
    if (done.current) return;
    const result = deleteAccount(accountId);
    if (!result.ok) {
      setConfirming(false);
      return;
    }
    done.current = true;
    onClose();
  }

  const hints = [
    ...(account.balance !== 0 ? [t("settings.accounts.deleteHintBalance")] : []),
    t("settings.accounts.deleteHintFinal"),
  ];

  return (
    <div className="space-y-5">
      <SheetHeader title={accountName(account, t)} onClose={onClose} />

      <dl className="divide-y divide-white/10">
        <DetailRow label={t("settings.accounts.balance")}>
          <Money amount={account.balance} currency={account.currency} />
        </DetailRow>
        <DetailRow label={t("settings.accounts.currency")}>{currencyLabel(account.currency)}</DetailRow>
        <DetailRow label={t("settings.accounts.type")}>{t(`accounts.${account.type}`)}</DetailRow>
      </dl>

      <form onSubmit={handleSubmit} noValidate className="space-y-3">
        <input
          value={name}
          onChange={(event) => {
            setName(event.target.value);
            setError(null);
          }}
          maxLength={ACCOUNT_NAME_MAX}
          autoComplete="off"
          placeholder={t(`accounts.${account.type}`)}
          aria-label={t("settings.accounts.rename")}
          aria-invalid={error !== null}
          className={`w-full rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-brand-100 placeholder:text-brand-100/40 ${focusRing}`}
        />
        {error ? (
          <p role="alert" className="text-xs text-loss">
            {t(`settings.accounts.errors.${error}`)}
          </p>
        ) : (
          <p className="text-xs text-brand-100/55">{t("settings.accounts.nameHint")}</p>
        )}
        <button
          type="submit"
          disabled={unchanged}
          className={`w-full rounded-2xl bg-brand-500 py-3.5 text-base font-semibold text-white shadow-glow transition-opacity disabled:opacity-40 disabled:shadow-none ${focusRing}`}
        >
          {t("settings.accounts.saveName")}
        </button>
      </form>

      {confirming && check.ok ? (
        <ConfirmDeleteBlock
          title={t("settings.accounts.deleteTitle")}
          hints={hints}
          onCancel={() => setConfirming(false)}
          onConfirm={handleDelete}
        />
      ) : (
        <div>
          <button
            type="button"
            disabled={!check.ok}
            onClick={() => setConfirming(true)}
            className={`flex w-full items-center justify-center gap-2 rounded-2xl border border-loss/40 py-3 text-sm font-semibold text-loss transition-opacity disabled:opacity-40 ${focusRing}`}
          >
            <Trash2 className="size-4" strokeWidth={1.75} aria-hidden />
            {t("settings.accounts.delete")}
          </button>
          {!check.ok && (
            <p role="alert" className="mt-2 text-xs text-brand-100/70">
              {t(`settings.accounts.cannotDelete.${check.reason}`)}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
