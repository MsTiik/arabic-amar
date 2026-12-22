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
  getCurrentUser,
  getSupabaseClient,
  isCloudSyncConfigured,
  loadCloudProgress,
  saveCloudProgress,
  signInWithEmail,
  signOutOfSync,
  takeSignInLinkArrival,
  verifyEmailCode,
  type SyncStatus,
} from "@/lib/supabase-progress";
import { identifyLearner, resetLearner, trackEvent } from "@/lib/analytics";
import {
  mergeProgress,
  replaceProgress,
  useProgress,
  useProgressStorageStatus,
  useProgressStorageSync,
} from "@/lib/progress";
import { useThemeSync } from "@/lib/theme";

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
  const bootstrappedRef = useRef(false);
  const skipNextSaveRef = useRef(false);
  const saveTimerRef = useRef<number | null>(null);
  const latestProgressRef = useRef(progress);

  useEffect(() => {
    latestProgressRef.current = progress;
  }, [progress]);

  const syncNow = useCallback(async () => {
    if (!configured || !user) return;
    setStatus("syncing");
    setError("");
    try {
      const cloudProgress = await loadCloudProgress(user.id);
      const currentProgress = latestProgressRef.current;
      const nextProgress = cloudProgress
        ? mergeProgress(currentProgress, cloudProgress)
        : currentProgress;
      if (cloudProgress) {
        skipNextSaveRef.current = true;
        replaceProgress(nextProgress);
      }
      await saveCloudProgress(user.id, nextProgress);
      setStatus("synced");
    } catch (err) {
      setStatus("error");
      setError(err instanceof Error ? err.message : "Progress sync failed.");
    }
  }, [configured, user]);

  useEffect(() => {
    if (!configured) return;
    const supabase = getSupabaseClient();
    if (!supabase) return;
    let mounted = true;
    getCurrentUser().then((currentUser) => {
      if (!mounted) return;
      setUser(currentUser);
      setStatus(currentUser ? "syncing" : "signed-out");
    });
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session?.user && takeSignInLinkArrival()) {
        trackEvent("sync_signed_in", { method: "link" });
      }
      setUser(session?.user ?? null);
      setStatus(session?.user ? "syncing" : "signed-out");
      setError("");
      bootstrappedRef.current = false;
    });
    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, [configured]);

  const userId = user?.id;
  useEffect(() => {
    if (userId) identifyLearner(userId);
  }, [userId]);

  useEffect(() => {
    if (!configured || !user || bootstrappedRef.current) return;
    bootstrappedRef.current = true;
    syncNow();
  }, [configured, syncNow, user]);

  useEffect(() => {
    if (!configured || !user || !bootstrappedRef.current) return;
    if (skipNextSaveRef.current) {
      skipNextSaveRef.current = false;
      return;
    }
    if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    saveTimerRef.current = window.setTimeout(async () => {
      try {
        await saveCloudProgress(user.id, progress);
        setStatus("synced");
        setError("");
      } catch (err) {
        setStatus("error");
        setError(err instanceof Error ? err.message : "Progress sync failed.");
      }
    }, 700);
    return () => {
      if (saveTimerRef.current) window.clearTimeout(saveTimerRef.current);
    };
  }, [configured, progress, user]);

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
          await signOutOfSync();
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
