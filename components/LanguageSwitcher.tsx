"use client";

import { LANGUAGES } from "@/lib/i18n/config";
import { useI18n } from "@/lib/i18n/provider";

export function LanguageSwitcher() {
  const { language, setLanguage, t } = useI18n();

  return (
    <section className="glass rounded-3xl p-4">
      <h2 className="mb-3 text-sm font-medium text-brand-100/70">
        {t("settings.language")}
      </h2>
      <div
        role="group"
        aria-label={t("settings.language")}
        className="grid grid-cols-2 gap-1 rounded-2xl bg-black/25 p-1"
      >
        {LANGUAGES.map((code) => {
          const selected = code === language;
          return (
            <button
              key={code}
              type="button"
              aria-pressed={selected}
              onClick={() => setLanguage(code)}
              className={`rounded-xl px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400 ${
                selected ? "bg-brand-500 text-white shadow-glow" : "text-brand-100/70"
              }`}
            >
              {t(`language.${code}`)}
            </button>
          );
        })}
      </div>
    </section>
  );
}
