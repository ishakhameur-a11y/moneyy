import {
  Car,
  Gamepad2,
  GraduationCap,
  Gift,
  HeartPulse,
  House,
  Plane,
  Receipt,
  ShoppingBag,
  Smartphone,
  Tag,
  Utensils,
  type LucideIcon,
} from "lucide-react";

export const CATEGORY_ICON_KEYS = [
  "food",
  "transport",
  "bills",
  "shopping",
  "health",
  "home",
  "fun",
  "education",
  "travel",
  "gifts",
  "phone",
  "other",
] as const;

export type CategoryIconKey = (typeof CATEGORY_ICON_KEYS)[number];

export const CATEGORY_ICONS: Record<CategoryIconKey, LucideIcon> = {
  food: Utensils,
  transport: Car,
  bills: Receipt,
  shopping: ShoppingBag,
  health: HeartPulse,
  home: House,
  fun: Gamepad2,
  education: GraduationCap,
  travel: Plane,
  gifts: Gift,
  phone: Smartphone,
  other: Tag,
};
