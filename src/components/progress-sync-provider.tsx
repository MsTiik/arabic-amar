"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { User } from "@supabase/supabase-js";

import {
  getSupabaseClient,
  isCloudSyncConfigured,
  loadCloudProgress,
  loadCloudUpdatedAt,
  saveCloudProgress,
  signInWithEmail,
  signOutOfSync,
  takeSignInLinkArrival,
  verifyEmailCode,
  type SyncStatus,
} from "@/lib/supabase-progress";
import { claimDevice, leaveDevice, ownsDevice } from "@/lib/device-owner";
import { identifyLearner, resetLearner, trackEvent } from "@/lib/analytics";
import {
  currentProgress,
  mergeProgress,
  replaceProgress,
  useProgress,
  useProgressStorageStatus,
  useProgressStorageSync,
} from "@/lib/progress";
import { clearSession } from "@/lib/saved-session";
import { useThemeSync } from "@/lib/theme";
import type { UserProgress } from "@/lib/types";

interface ProgressSyncContextValue {
  configured: boolean;
  user: User | null;
  status: SyncStatus;
  error: string;
  signIn: (email: string) => Promise<void>;
  verifyCode: (email: string, code: string) => Promise<void>;
  signOut: () => Promise<void>;
  syncNow: () => Promise<void>;
}

function normalizeSignInError(err: unknown): Error {
  const message = err instanceof Error ? err.message : "Sign-in failed.";
  if (/rate limit|too many/i.test(message)) {
    return new Error(
      "Too many sign-in emails were requested. Please wait 15–60 minutes before trying again.",
    );
  }
  return err instanceof Error ? err : new Error(message);
}

const ProgressSyncContext = createContext<ProgressSyncContextValue | null>(null);

export function ProgressSyncProvider({ children }: { children: ReactNode }) {
  useProgressStorageSync();
  useThemeSync();

  const configured = isCloudSyncConfigured();
  const progress = useProgress();
  const [user, setUser] = useState<User | null>(null);
  const [status, setStatus] = useState<SyncStatus>(configured ? "signed-out" : "disabled");
  const [error, setError] = useState("");
  const userId = user?.id;
  /** What the cloud held after our last sync: its time stamp and our copy of it. */
  const syncedRef = useRef<{ userId: string; updatedAt: string | null; progress: UserProgress } | null>(null);
  const runningRef = useRef<Promise<void>>(Promise.resolve());

  /** Fetch what another device saved (only if something did), merge, save. */
  const syncNow = useCallback((): Promise<void> => {
    if (!configured || !userId) return Promise.resolve();
    const run = async () => {
      // Someone else may have signed in here since this was asked for, or while
      // it waits for the network: their progress must not be mixed with this.
      if (!ownsDevice(userId)) return;
      try {
        const known = syncedRef.current?.userId === userId ? syncedRef.current : null;
        const updatedAt = await loadCloudUpdatedAt(userId);
        if (updatedAt && updatedAt !== known?.updatedAt) {
          setStatus("syncing");
          const cloud = await loadCloudProgress(userId);
          if (!ownsDevice(userId)) return;
          if (cloud) {
            const merged = mergeProgress(currentProgress(), cloud);
            syncedRef.current = { userId, updatedAt: null, progress: merged };
            replaceProgress(merged);
          }
        }
        if (!ownsDevice(userId)) return;
        const progress = currentProgress();
        if (!updatedAt || updatedAt !== known?.updatedAt || progress !== known?.progress) {
          const savedAt = await saveCloudProgress(userId, progress);
          syncedRef.current = { userId, updatedAt: savedAt, progress };
        }
        setStatus("synced");
        setError("");
      } catch (err) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Progress sync failed.");
      }
    };
    // One at a time, so a slow save can't land after a newer one.
    runningRef.current = runningRef.current.then(run);
    return runningRef.current;
  }, [configured, userId]);

  // The saved sign-in is reported as the first auth event, even offline.
  useEffect(() => {
    if (!configured) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user && takeSignInLinkArrival()) {
        trackEvent("sync_signed_in", { method: "link" });
      }
      const next = session?.user ?? null;
      if (next && claimDevice(next.id)) {
        syncedRef.current = null;
        clearSession();
      }
      setUser((current) => (current?.id === next?.id ? current : next));
      if (!next) setStatus("signed-out");
    });
    return () => subscription.unsubscribe();
  }, [configured]);

  useEffect(() => {
    if (userId) identifyLearner(userId);
  }, [userId]);

  // On sign-in, and whenever this device comes back: another may have moved on.
  useEffect(() => {
    if (!userId) return;
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setStatus("syncing");
    void syncNow();
    const onReturn = () => {
      if (document.visibilityState === "visible") void syncNow();
    };
    window.addEventListener("online", onReturn);
    document.addEventListener("visibilitychange", onReturn);
    return () => {
      window.removeEventListener("online", onReturn);
      document.removeEventListener("visibilitychange", onReturn);
    };
  }, [syncNow, userId]);

  // Save soon after each change.
  useEffect(() => {
    if (!userId || syncedRef.current?.progress === progress) return;
    const timer = window.setTimeout(() => void syncNow(), 700);
    return () => window.clearTimeout(timer);
  }, [progress, syncNow, userId]);

  const value = useMemo<ProgressSyncContextValue>(
    () => ({
      configured,
      user,
      status,
      error,
      signIn: async (email: string) => {
        setStatus("syncing");
        setError("");
        try {
          await signInWithEmail(email);
          trackEvent("sync_code_requested", {});
          setStatus("signed-out");
        } catch (err) {
          const normalized = normalizeSignInError(err);
          setStatus("error");
          setError(normalized.message);
          throw normalized;
        }
      },
      verifyCode: async (email: string, code: string) => {
        setStatus("syncing");
        setError("");
        try {
          await verifyEmailCode(email, code);
          trackEvent("sync_signed_in", { method: "code" });
        } catch (err) {
          const message =
            err instanceof Error ? err.message : "Code verification failed.";
          setStatus("error");
          setError(message);
          throw err instanceof Error ? err : new Error(message);
        }
      },
      signOut: async () => {
        try {
          // Send the last answers first, but don't wait long on a poor connection.
          await Promise.race([syncNow(), new Promise((done) => setTimeout(done, 3000))]);
          await signOutOfSync();
          leaveDevice();
          syncedRef.current = null;
          clearSession();
          trackEvent("sync_signed_out", {});
          resetLearner();
          setUser(null);
          setStatus(configured ? "signed-out" : "disabled");
          setError("");
        } catch (err) {
          setStatus("error");
          setError(err instanceof Error ? err.message : "Sign-out failed.");
        }
      },
      syncNow,
    }),
    [configured, error, status, syncNow, user],
  );

  return (
    <ProgressSyncContext.Provider value={value}>
      {children}
      <StorageSaveWarning />
    </ProgressSyncContext.Provider>
  );
}

/** Shown when this device refuses to store progress (full storage or a
 *  private window), so a learner isn't surprised by lost work later. */
function StorageSaveWarning() {
  const storageStatus = useProgressStorageStatus();
  const [dismissed, setDismissed] = useState(false);
  if (storageStatus !== "save-failed" || dismissed) return null;
  return (
    <div
      role="status"
      className="fixed inset-x-3 bottom-[calc(var(--tabbar-height)+0.75rem+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-start gap-3 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-950 shadow-lg md:bottom-6 dark:border-amber-700 dark:bg-amber-950 dark:text-amber-50"
    >
      <p className="flex-1">
        Progress couldn&apos;t be saved on this device. Your browser may be in private mode or out
        of storage space.
      </p>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        className="rounded-md px-2 py-1 font-medium underline underline-offset-2"
      >
        Dismiss
      </button>
    </div>
  );
}

export function useProgressSync(): ProgressSyncContextValue {
  const value = useContext(ProgressSyncContext);
  if (!value) {
    return {
      configured: false,
      user: null,
      status: "disabled",
      error: "",
      signIn: async () => undefined,
      verifyCode: async () => undefined,
      signOut: async () => undefined,
      syncNow: async () => undefined,
    };
  }
  return value;
}
