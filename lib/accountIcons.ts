import { CreditCard, Landmark, Wallet, type LucideIcon } from "lucide-react";
import type { AccountType } from "./types";

export const ACCOUNT_ICONS: Record<AccountType, LucideIcon> = {
  cash: Wallet,
  bank: Landmark,
  card: CreditCard,
};

export const ACCOUNT_TYPES: readonly AccountType[] = ["cash", "bank", "card"];
