"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Plus } from "lucide-react";
import { useCallback, useState } from "react";
import { Money } from "@/components/Money";
import { ACCOUNT_ICONS } from "@/lib/accountIcons";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import { AccountCreateSheet } from "./AccountCreateSheet";
import { AccountEditSheet } from "./AccountEditSheet";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

export function AccountsCard() {
  const { t } = useI18n();
  const { data, currencyLabel } = useStore();
  const reduceMotion = useReducedMotion();

  const [createOpen, setCreateOpen] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [editOpen, setEditOpen] = useState(false);

  const closeCreate = useCallback(() => setCreateOpen(false), []);
  const closeEdit = useCallback(() => setEditOpen(false), []);

  return (
    <>
      <section className="glass rounded-3xl p-4">
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-sm font-medium text-brand-100/70">{t("settings.accounts.title")}</h2>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className={`inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-3.5 py-2 text-sm font-semibold text-white shadow-glow ${focusRing}`}
          >
            <Plus className="size-4" strokeWidth={2} aria-hidden />
            {t("settings.accounts.add")}
          </button>
        </div>

        <ul className="mt-3 space-y-2">
          <AnimatePresence initial={false}>
            {data.accounts.map((account) => {
              const Icon = ACCOUNT_ICONS[account.type];
              return (
                <motion.li
                  key={account.id}
                  initial={reduceMotion ? false : { opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: -8 }}
                  transition={{ duration: reduceMotion ? 0 : 0.18 }}
                >
                  <button
                    type="button"
                    onClick={() => {
                      setEditId(account.id);
                      setEditOpen(true);
                    }}
                    className={`flex w-full items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-3 text-start ${focusRing}`}
                  >
                    <span
                      role="img"
                      aria-label={t(`accounts.${account.type}`)}
                      className="grid size-10 shrink-0 place-items-center rounded-xl bg-white/10 text-brand-100"
                    >
                      <Icon className="size-5" strokeWidth={1.75} aria-hidden />
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-brand-100">
                        {accountName(account, t)}
                      </span>
                      <span className="block text-xs text-brand-100/55">
                        {currencyLabel(account.currency)}
                      </span>
                    </span>
                    <Money
                      amount={account.balance}
                      currency={account.currency}
                      className="shrink-0 text-sm font-semibold text-brand-100"
                    />
                  </button>
                </motion.li>
              );
            })}
          </AnimatePresence>
        </ul>
      </section>

      {/* Outside the glass card: backdrop-filter would break position: fixed. */}
      <AccountCreateSheet open={createOpen} onClose={closeCreate} />
      <AccountEditSheet open={editOpen} accountId={editId} onClose={closeEdit} />
    </>
  );
}
