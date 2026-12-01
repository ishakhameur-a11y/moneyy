"use client";

import { Screen } from "@/components/Screen";
import { CategoriesSection } from "@/components/expenses/CategoriesSection";
import { SpendingChart } from "@/components/expenses/SpendingChart";
import { TransactionsSection } from "@/components/expenses/TransactionsSection";

export function ExpensesScreen() {
  return (
    <Screen id="expenses">
      <div className="space-y-4">
        <SpendingChart />
        <CategoriesSection />
        <TransactionsSection />
      </div>
    </Screen>
  );
}
