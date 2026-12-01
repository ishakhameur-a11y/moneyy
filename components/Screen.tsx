"use client";

import type { ReactNode } from "react";
import { useI18n } from "@/lib/i18n/provider";
import type { ScreenId } from "@/lib/nav";
import { ComingSoon } from "./ComingSoon";

export function Screen({ id, children }: { id: ScreenId; children?: ReactNode }) {
  const { t } = useI18n();

  return (
    <main className="mx-auto w-full max-w-md px-5 pt-[calc(env(safe-area-inset-top)+1.5rem)] pb-40">
      <h1 className="text-2xl font-semibold text-brand-100">
        {t(`screens.${id}.title`)}
      </h1>
      <div className="mt-6">{children ?? <ComingSoon id={id} />}</div>
    </main>
  );
}
