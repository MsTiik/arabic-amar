"use client";

import { useEffect, useSyncExternalStore } from "react";
import { Share, SquarePlus, X } from "lucide-react";

import { trackEvent } from "@/lib/analytics";
import { deviceStorage } from "@/lib/device-storage";
import { useProgress } from "@/lib/progress";
import { isReturningLearner } from "@/lib/whats-new";

const DISMISS_KEY = "arabic-amar:install-hint:v1";

/** Remembered here too, so the hint closes even when storage is full or blocked. */
let dismissed = false;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function getSnapshot(): boolean {
  return (
    !dismissed &&
    /iPad|iPhone|iPod/.test(navigator.userAgent) &&
    !window.matchMedia("(display-mode: standalone)").matches &&
    !(navigator as Navigator & { standalone?: boolean }).standalone &&
    !deviceStorage().getItem(DISMISS_KEY)
  );
}

function getServerSnapshot(): boolean {
  return false;
}

function dismiss() {
  dismissed = true;
  try {
    deviceStorage().setItem(DISMISS_KEY, "dismissed");
  } catch {
    // Full storage: the hint stays closed until the page is reloaded.
  }
  listeners.forEach((l) => l());
}

/**
 * Registers the service worker (production only, to keep dev caching sane)
 * and shows a one-time "Add to Home Screen" hint to iPhone/iPad visitors,
 * where the browser never prompts on its own. The hint waits until someone has
 * practised, and the `install-hint` class keeps it off running sessions, where
 * it would cover the answer buttons.
 */
export function PwaSetup() {
  const installable = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  const showHint = isReturningLearner(useProgress()) && installable;

  useEffect(() => {
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production") {
      navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {
        // Offline support is progressive enhancement; ignore failures.
      });
    }
  }, []);

  useEffect(() => {
    const onInstalled = () => trackEvent("app_installed", {});
    window.addEventListener("appinstalled", onInstalled);
    return () => window.removeEventListener("appinstalled", onInstalled);
  }, []);

  if (!showHint) return null;

  return (
    <div
      role="status"
      className="install-hint fixed inset-x-3 bottom-[calc(var(--tabbar-height)+0.75rem+env(safe-area-inset-bottom))] z-50 md:bottom-3 flex items-start gap-3 surface p-4 text-sm text-card-foreground shadow-lg"
    >
      <div className="min-w-0">
        <p className="font-semibold">Install Arabic Amar</p>
        <p className="mt-1 text-muted-foreground">
          Tap <Share className="inline h-4 w-4 align-text-bottom" aria-label="Share" /> Share,
          then <SquarePlus className="inline h-4 w-4 align-text-bottom" aria-hidden />{" "}
          &ldquo;Add to Home Screen&rdquo; to use this site as an app.
        </p>
      </div>
      <button
        type="button"
        onClick={dismiss}
        aria-label="Dismiss install hint"
        className="icon-btn ml-auto shrink-0"
      >
        <X className="h-4 w-4" aria-hidden />
      </button>
    </div>
  );
}
