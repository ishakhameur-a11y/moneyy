import { CATEGORY_COLORS, colorWithAlpha, type CategoryColorKey } from "@/lib/categoryColors";
import { CATEGORY_ICONS, type CategoryIconKey } from "@/lib/categoryIcons";

interface CategoryBadgeProps {
  icon: CategoryIconKey;
  color: CategoryColorKey;
  /** Tailwind size classes. */
  className?: string;
}

/** The category icon inside a circle tinted with the category colour. */
export function CategoryBadge({ icon, color, className = "size-10" }: CategoryBadgeProps) {
  const Icon = CATEGORY_ICONS[icon];
  const hex = CATEGORY_COLORS[color];

  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center rounded-full ${className}`}
      style={{ backgroundColor: colorWithAlpha(hex, 0.18), color: hex }}
    >
      <Icon className="size-1/2" strokeWidth={1.75} />
    </span>
  );
}
