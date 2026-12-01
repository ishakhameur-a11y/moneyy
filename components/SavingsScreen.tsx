"use client";

import { useCallback, useState } from "react";
import { Screen } from "@/components/Screen";
import { SavingsBalanceCard } from "@/components/savings/SavingsBalanceCard";
import { SavingsGrowthChart } from "@/components/savings/SavingsGrowthChart";
import { SavingsHistory } from "@/components/savings/SavingsHistory";
import { SavingsMoveSheet } from "@/components/savings/SavingsMoveSheet";
import { SavingsRateCard } from "@/components/savings/SavingsRateCard";

export function SavingsScreen() {
  const [moveMode, setMoveMode] = useState<"deposit" | "withdraw" | null>(null);
  const openDeposit = useCallback(() => setMoveMode("deposit"), []);
  const openWithdraw = useCallback(() => setMoveMode("withdraw"), []);
  const closeMove = useCallback(() => setMoveMode(null), []);

  return (
    <Screen id="savings">
      <div className="space-y-4">
        <SavingsBalanceCard onDeposit={openDeposit} onWithdraw={openWithdraw} />
        <SavingsGrowthChart />
        <SavingsRateCard />
        <SavingsHistory />
      </div>
      {/* Outside the glass cards: backdrop-filter would break position: fixed. */}
      <SavingsMoveSheet mode={moveMode} onClose={closeMove} />
    </Screen>
  );
}
