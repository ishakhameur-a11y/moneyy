"use client";

import { useState, type FormEvent } from "react";
import { USD_RATE_MAX, USD_RATE_MIN, isValidUsdRate, round2 } from "@/lib/calc";
import { fillTemplate, parseAmount } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

export function ExchangeRateCard() {
  const { ready, data } = useStore();
  const rate = data.settings.usdRate;
  const currency = data.settings.mainCurrency;

  // The form starts from the saved rate. A new key restarts it when the saved data arrives
  // after mount, or when the rate changes from outside (import, erase).
  return <RateForm key={`${ready}-${rate}-${currency}`} rate={rate} />;
}

function RateForm({ rate }: { rate: number }) {
  const { t } = useI18n();
  const { setUsdRate, currencyLabel } = useStore();
  const [text, setText] = useState(String(rate));

  const value = parseAmount(text);
  const valid = value !== null && isValidUsdRate(value);
  const changed = valid && round2(value) !== rate;

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!valid || !changed) return;
    setUsdRate(value);
  }

  return (
    <section className="glass rounded-3xl p-4">
      <h2 className="text-sm font-medium text-brand-100/70">{t("settings.rate.title")}</h2>
      <p className="mt-3 text-lg font-semibold text-brand-100" dir="auto">
        {fillTemplate(t("settings.rate.current"), { rate: String(rate), currency: currencyLabel("DZD") })}
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-3 flex items-start gap-2">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          inputMode="decimal"
          autoComplete="off"
          dir="ltr"
          aria-label={t("settings.rate.inputLabel")}
          aria-invalid={!valid}
          className={`min-w-0 flex-1 rounded-2xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-brand-100 ${focusRing}`}
        />
        <button
          type="submit"
          disabled={!changed}
          className={`shrink-0 rounded-2xl bg-brand-500 px-5 py-3 text-sm font-semibold text-white shadow-glow transition-opacity disabled:opacity-40 disabled:shadow-none ${focusRing}`}
        >
          {t("settings.rate.save")}
        </button>
      </form>

      {valid ? (
        <p className="mt-2 text-xs text-brand-100/55">{t("settings.rate.hint")}</p>
      ) : (
        <p role="alert" className="mt-2 text-xs text-loss">
          {fillTemplate(t("settings.rate.error"), {
            min: String(USD_RATE_MIN),
            max: String(USD_RATE_MAX),
          })}
        </p>
      )}
    </section>
  );
}
