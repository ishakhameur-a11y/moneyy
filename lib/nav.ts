import {
  House,
  PiggyBank,
  Receipt,
  Settings,
  TrendingUp,
  type LucideIcon,
} from "lucide-react";

export type ScreenId = "home" | "expenses" | "savings" | "investments" | "settings";

export const SCREEN_ICONS: Record<ScreenId, LucideIcon> = {
  home: House,
  expenses: Receipt,
  savings: PiggyBank,
  investments: TrendingUp,
  settings: Settings,
};

export interface NavItem {
  id: ScreenId;
  href: string;
}

// Order = from the start edge to the end edge of the bar, with Home in the middle.
// Each side reads outward from Home: expenses then settings on one side, savings then
// investments on the other. The bar is a grid row, so RTL (Arabic) and LTR (English)
// mirror it automatically.
export const NAV_ITEMS: readonly NavItem[] = [
  { id: "settings", href: "/settings" },
  { id: "expenses", href: "/expenses" },
  { id: "home", href: "/" },
  { id: "savings", href: "/savings" },
  { id: "investments", href: "/investments" },
];

export function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  return pathname === href || pathname.startsWith(`${href}/`);
}
