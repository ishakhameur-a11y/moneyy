"use client";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { Screen } from "@/components/Screen";
import { SavingsRateCard } from "@/components/savings/SavingsRateCard";
import { AccountsCard } from "@/components/settings/AccountsCard";
import { BackupCard } from "@/components/settings/BackupCard";
import { CurrencyCard } from "@/components/settings/CurrencyCard";
import { DataCard } from "@/components/settings/DataCard";
import { ExchangeRateCard } from "@/components/settings/ExchangeRateCard";

export function SettingsScreen() {
  return (
    <Screen id="settings">
      {/* A flex column: the fixed sheets inside each card's fragment take no space in it. */}
      <div className="flex flex-col gap-4">
        <LanguageSwitcher />
        <CurrencyCard />
        <ExchangeRateCard />
        <AccountsCard />
        <SavingsRateCard />
        <BackupCard />
        <DataCard />
      </div>
    </Screen>
  );
}
