"use client";

import { SegmentedControl } from "@/components/SegmentedControl";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";
import { MAIN_CURRENCIES } from "@/lib/types";

export function CurrencyCard() {
  const { t } = useI18n();
  const { data, setMainCurrency } = useStore();

  return (
    <section className="glass rounded-3xl p-4">
      <h2 className="mb-3 text-sm font-medium text-brand-100/70">{t("settings.mainCurrency.title")}</h2>
      <SegmentedControl
        label={t("settings.mainCurrency.title")}
        value={data.settings.mainCurrency}
        options={MAIN_CURRENCIES.map((code) => ({
          value: code,
          label: t(`settings.mainCurrency.${code}`),
        }))}
        onChange={setMainCurrency}
      />
      <p className="mt-2 text-xs text-brand-100/55">{t("settings.mainCurrency.hint")}</p>
    </section>
  );
}
