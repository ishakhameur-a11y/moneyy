"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/provider";
import { NAV_ITEMS, SCREEN_ICONS, isActive } from "@/lib/nav";

const focusRing =
  "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-400";

export function BottomNav() {
  const pathname = usePathname();
  const { t } = useI18n();

  return (
    <nav
      aria-label={t("nav.label")}
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[calc(env(safe-area-inset-bottom)+0.75rem)]"
    >
      <ul className="glass pointer-events-auto grid w-full max-w-md grid-cols-5 rounded-[28px] px-1.5 py-2">
        {NAV_ITEMS.map(({ id, href }) => {
          const Icon = SCREEN_ICONS[id];
          const active = isActive(pathname, href);

          return (
            <li key={id} className="flex justify-center">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex w-full flex-col items-center gap-0.5 rounded-2xl ${focusRing}`}
              >
                {id === "home" ? (
                  // Same slot height as the other icons so the labels line up;
                  // the bubble itself rises above the bar.
                  <span className="relative block size-10">
                    <span
                      className={`absolute inset-x-0 bottom-1.5 mx-auto grid size-14 place-items-center rounded-full bg-linear-to-b from-brand-400 to-brand-500 text-white ring-1 ring-white/25 ${
                        active ? "shadow-glow-strong" : "shadow-glow"
                      }`}
                    >
                      <Icon className="size-6" strokeWidth={2} aria-hidden />
                    </span>
                  </span>
                ) : (
                  <span
                    className={`grid size-10 place-items-center rounded-2xl transition-colors ${
                      active
                        ? "bg-brand-500/20 text-brand-100 shadow-glow"
                        : "text-brand-100/55"
                    }`}
                  >
                    <Icon
                      className="size-[22px]"
                      strokeWidth={active ? 2 : 1.75}
                      aria-hidden
                    />
                  </span>
                )}
                <span
                  className={`text-[11px] leading-4 whitespace-nowrap ${
                    active ? "font-semibold text-brand-100" : "font-medium text-brand-100/55"
                  }`}
                >
                  {t(`nav.${id}`)}
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
