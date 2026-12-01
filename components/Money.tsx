"use client";

import { animate as tween, useReducedMotion } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import { formatMoney } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import type { Currency } from "@/lib/types";

const COUNT_SECONDS = 0.9;

interface MoneyProps {
  amount: number;
  currency: Currency;
  /** Count from the last value shown to the new one (instead of jumping). */
  animate?: boolean;
  /** Show "+" before positive amounts. The minus sign is always shown. */
  signed?: boolean;
  className?: string;
}

export function Money({
  amount,
  currency,
  animate: counts = false,
  signed = false,
  className = "",
}: MoneyProps) {
  const { language } = useI18n();
  const reduceMotion = useReducedMotion();
  const enabled = counts && !reduceMotion;

  const [shown, setShown] = useState(amount);
  const lastShown = useRef(amount);

  useEffect(() => {
    if (!enabled) {
      lastShown.current = amount;
      setShown(amount);
      return;
    }

    const controls = tween(lastShown.current, amount, {
      duration: COUNT_SECONDS,
      ease: "easeOut",
      onUpdate: (value) => {
        lastShown.current = value;
        setShown(value);
      },
    });
    return () => controls.stop();
  }, [amount, enabled]);

  return (
    // dir="ltr" keeps the number and the symbol in order inside Arabic text.
    // The text comes from Intl, which can differ slightly between server and browser.
    <span dir="ltr" suppressHydrationWarning className={`inline-block tabular-nums ${className}`}>
      {formatMoney(enabled ? shown : amount, currency, language, { signed })}
    </span>
  );
}
