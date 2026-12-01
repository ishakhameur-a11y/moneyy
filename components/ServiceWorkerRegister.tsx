"use client";

import { useEffect } from "react";

// Registers the service worker in production builds only, so dev hot-reload
// never fights with cached assets.
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (!("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
      // Offline support is an enhancement; the app works without it.
    });
  }, []);

  return null;
}
