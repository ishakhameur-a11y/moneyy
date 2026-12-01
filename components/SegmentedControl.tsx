"use client";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface SegmentedControlProps<T extends string> {
  /** Accessible name of the group (already translated). */
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (value: T) => void;
  className?: string;
}

export function SegmentedControl<T extends string>({
  label,
  value,
  options,
  onChange,
  className = "",
}: SegmentedControlProps<T>) {
  return (
    <div
      role="group"
      aria-label={label}
      style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}
      className={`grid gap-1 rounded-2xl bg-black/25 p-1 ${className}`}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            type="button"
            aria-pressed={selected}
            onClick={() => onChange(option.value)}
            className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${focusRing} ${
              selected ? "bg-brand-500 text-white shadow-glow" : "text-brand-100/70"
            }`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
