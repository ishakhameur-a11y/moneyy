"use client";

import { useCallback, useState } from "react";
import { AddTransactionSheet } from "@/components/AddTransactionSheet";
import { Screen } from "@/components/Screen";
import { AccountCards } from "@/components/home/AccountCards";
import { BalanceCard } from "@/components/home/BalanceCard";
import { MonthSummary } from "@/components/home/MonthSummary";
import { RecentTransactions } from "@/components/home/RecentTransactions";

export function HomeScreen() {
  const [sheetOpen, setSheetOpen] = useState(false);
  const openSheet = useCallback(() => setSheetOpen(true), []);
  const closeSheet = useCallback(() => setSheetOpen(false), []);

  return (
    <Screen id="home">
      <div className="space-y-4">
        <BalanceCard />
        <AccountCards onAdd={openSheet} />
        <MonthSummary />
        <RecentTransactions />
      </div>
      {/* Outside the glass cards: backdrop-filter would break position: fixed. */}
      <AddTransactionSheet open={sheetOpen} onClose={closeSheet} />
    </Screen>
  );
}
