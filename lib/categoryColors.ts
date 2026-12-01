export const CATEGORY_COLOR_KEYS = [
  "blue",
  "sky",
  "teal",
  "green",
  "violet",
  "pink",
  "orange",
  "slate",
] as const;

export type CategoryColorKey = (typeof CATEGORY_COLOR_KEYS)[number];

// Fixed values that read well on the dark background (not part of the theme).
export const CATEGORY_COLORS: Record<CategoryColorKey, string> = {
  blue: "#3781fc",
  sky: "#38bdf8",
  teal: "#2dd4bf",
  green: "#4ade80",
  violet: "#a78bfa",
  pink: "#f472b6",
  orange: "#fb923c",
  slate: "#94a3b8",
};

/** "#rrggbb" + opacity (0 to 1) as an 8-digit hex colour. */
export function colorWithAlpha(hex: string, alpha: number): string {
  return `${hex}${Math.round(alpha * 255).toString(16).padStart(2, "0")}`;
}
