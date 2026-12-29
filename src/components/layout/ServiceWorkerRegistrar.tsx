"use client";

import { useEffect } from "react";
import { withBasePath } from "@/lib/base-path";

/**
 * Registers the lightweight offline-first Service Worker in production builds only
 * so Next.js dev HMR is never intercepted while mobile airplane-mode reopen works.
 */
export function ServiceWorkerRegistrar(): null {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production") return;
    if (typeof window === "undefined" || !("serviceWorker" in navigator)) return;

    const swUrl = withBasePath("/sw.js");
    const scope = withBasePath("/");

    navigator.serviceWorker.register(swUrl, { scope }).catch((error: unknown) => {
      console.error("Service worker registration failed:", error);
    });
  }, []);

  return null;
}
