"use client";

import { useI18n } from "@/lib/i18n/provider";
import { SCREEN_ICONS, type ScreenId } from "@/lib/nav";

export function ComingSoon({ id }: { id: ScreenId }) {
  const { t } = useI18n();
  const Icon = SCREEN_ICONS[id];

  return (
    <section className="glass flex flex-col items-center gap-3 rounded-3xl px-6 py-14 text-center">
      <span className="mb-1 grid size-14 place-items-center rounded-2xl bg-brand-500/15 text-brand-400 shadow-glow">
        <Icon className="size-7" strokeWidth={1.75} aria-hidden />
      </span>
      <p className="text-lg font-semibold text-brand-100">{t("common.comingSoon")}</p>
      <p className="text-sm text-brand-100/60">{t("common.comingSoonHint")}</p>
    </section>
  );
}
