"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useEffect, type ReactNode } from "react";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  /** Accessible name of the dialog (already translated). */
  label: string;
  children: ReactNode;
}

/**
 * Backdrop + sliding panel with Escape to close and role="dialog".
 * Render it outside any .glass card: backdrop-filter would break position: fixed.
 */
export function BottomSheet({ open, onClose, label, children }: BottomSheetProps) {
  const reduceMotion = useReducedMotion();

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  const fade = { duration: reduceMotion ? 0 : 0.2 };
  const rise = reduceMotion
    ? { duration: 0 }
    : { type: "spring" as const, damping: 32, stiffness: 340 };

  return (
    <AnimatePresence>
      {open && (
        // Above the bottom bar (z-50). Fixed, so it never depends on the page layout.
        <div key="bottom-sheet" className="fixed inset-0 z-[60]">
          <motion.div
            aria-hidden
            className="absolute inset-0 touch-none bg-black/60"
            onClick={onClose}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={fade}
          />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label={label}
            className="glass absolute inset-x-0 bottom-0 mx-auto max-h-full w-full max-w-md overflow-y-auto overscroll-contain rounded-t-3xl px-5 pt-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)]"
            initial={{ y: "100%" }}
            animate={{ y: 0 }}
            exit={{ y: "100%" }}
            transition={rise}
          >
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
