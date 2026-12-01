"use client";

import type { ReactNode } from "react";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

interface ChipProps {
  selected: boolean;
  onClick: () => void;
  /** Small colour dot before the label (category colour). */
  dotColor?: string;
  children: ReactNode;
}

export function Chip({ selected, onClick, dotColor, children }: ChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={`inline-flex max-w-full items-center gap-2 rounded-full border px-4 py-2 text-sm font-medium transition-colors ${focusRing} ${
        selected
          ? "border-transparent bg-brand-500 text-white shadow-glow"
          : "border-white/10 bg-white/5 text-brand-100/80"
      }`}
    >
      {dotColor && (
        <span aria-hidden className="size-2 shrink-0 rounded-full" style={{ backgroundColor: dotColor }} />
      )}
      <span className="truncate">{children}</span>
    </button>
  );
}
