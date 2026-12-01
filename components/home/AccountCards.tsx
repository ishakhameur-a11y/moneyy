"use client";

import { Plus } from "lucide-react";
import { Money } from "@/components/Money";
import { ACCOUNT_ICONS } from "@/lib/accountIcons";
import { accountName } from "@/lib/accounts";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

export function AccountCards({ onAdd }: { onAdd: () => void }) {
  const { t } = useI18n();
  const { data } = useStore();

  return (
    <section className="glass rounded-3xl p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-sm font-medium text-brand-100/70">{t("home.accounts")}</h2>
        <button
          type="button"
          onClick={onAdd}
          className="inline-flex items-center gap-1.5 rounded-full bg-brand-500 px-3.5 py-2 text-sm font-semibold text-white shadow-glow focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400"
        >
          <Plus className="size-4" strokeWidth={2} aria-hidden />
          {t("tx.add")}
        </button>
      </div>

      <ul className="-mx-5 mt-4 flex snap-x snap-mandatory gap-3 overflow-x-auto px-5 pb-1 scroll-px-5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {data.accounts.map((account) => {
          const Icon = ACCOUNT_ICONS[account.type];
          return (
            <li
              key={account.id}
              className="w-40 shrink-0 snap-start rounded-2xl border border-white/10 bg-linear-to-b from-brand-500/30 to-brand-900/40 p-4"
            >
              <span className="grid size-9 place-items-center rounded-xl bg-white/10 text-brand-100">
                <Icon className="size-[18px]" strokeWidth={1.75} aria-hidden />
              </span>
              <p className="mt-4 text-sm font-medium text-brand-100/70">
                {accountName(account, t)}
              </p>
              <Money
                amount={account.balance}
                currency={account.currency}
                animate
                className="mt-1 text-lg font-semibold text-brand-100"
              />
            </li>
          );
        })}
      </ul>
    </section>
  );
}
