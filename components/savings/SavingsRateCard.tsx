"use client";

import { Minus, Plus, type LucideIcon } from "lucide-react";
import { fillTemplate } from "@/lib/format";
import { useI18n } from "@/lib/i18n/provider";
import { useStore } from "@/lib/store";

const STEP = 5;

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

export function SavingsRateCard() {
  const { t } = useI18n();
  const { data, setSavingsPct } = useStore();
  const pct = data.settings.savingsPct;

  return (
    <section className="glass rounded-3xl p-5">
      <h2 className="text-sm font-medium text-brand-100/70">{t("savings.rate.title")}</h2>

      <div className="mt-4 flex items-center justify-between gap-3">
        <StepButton
          icon={Minus}
          label={t("savings.rate.decrease")}
          disabled={pct <= 0}
          onClick={() => setSavingsPct(pct - STEP)}
        />
        <p className="min-w-0 text-center text-lg font-semibold text-brand-100">
          {fillTemplate(t("savings.rate.value"), { saved: String(pct), spent: String(100 - pct) })}
        </p>
        <StepButton
          icon={Plus}
          label={t("savings.rate.increase")}
          disabled={pct >= 100}
          onClick={() => setSavingsPct(pct + STEP)}
        />
      </div>

      <p className="mt-3 text-center text-xs text-brand-100/55">{t("savings.rate.hint")}</p>
    </section>
  );
}

function StepButton({
  icon: Icon,
  label,
  disabled,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      disabled={disabled}
      onClick={onClick}
      className={`grid size-11 shrink-0 place-items-center rounded-full border border-white/10 bg-white/10 text-brand-100 transition-opacity disabled:opacity-40 ${focusRing}`}
    >
      <Icon className="size-5" strokeWidth={2} aria-hidden />
    </button>
  );
}
