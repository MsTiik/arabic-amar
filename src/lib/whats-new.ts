import type { UserProgress } from "./types";

/**
 * One-time "what's new" announcement for returning learners. The stored value
 * is the id of the last announcement seen, so a future announcement only needs
 * a new id to show once more.
 */
export const WHATS_NEW_STORAGE_KEY = "arabic-amar:whats-new-seen:v1";
export const WHATS_NEW_ID = "names-of-allah-sets-2026-12";
/** When the announced change went live. Anyone who started later has only ever
 *  known the site with it, so it is not news to them. Update with the id. */
export const WHATS_NEW_RELEASED_AT = "2026-12-11T22:15:00.000Z";

/** Pages where a pop-up would interrupt (a session) or repeat what the page says. */
const QUIET_PATH_PREFIXES = ["/practice", "/start", "/vocabulary/names-of-allah", "/sync", "/admin"];

interface StorageLike {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

/** Someone who has used the site before on this device or synced account. */
export function isReturningLearner(progress: UserProgress): boolean {
  return Object.keys(progress.words).length > 0 || progress.streak.lastDay !== "";
}

export function shouldShowWhatsNew({
  progress,
  storage,
  pathname,
}: {
  progress: UserProgress;
  storage: StorageLike;
  pathname: string;
}): boolean {
  if (!isReturningLearner(progress)) return false;
  if (Date.parse(progress.startedAt) >= Date.parse(WHATS_NEW_RELEASED_AT)) return false;
  if (QUIET_PATH_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`))) {
    return false;
  }
  try {
    return storage.getItem(WHATS_NEW_STORAGE_KEY) !== WHATS_NEW_ID;
  } catch {
    // If we can't remember a dismissal, don't show it at all: a pop-up on
    // every page would be worse than missing the announcement.
    return false;
  }
}

export function markWhatsNewSeen(storage: StorageLike): void {
  try {
    storage.setItem(WHATS_NEW_STORAGE_KEY, WHATS_NEW_ID);
  } catch {
    // Storage blocked: nothing to remember.
  }
}
