import { deviceStorage } from "./device-storage";
import { readNamesPace } from "./names-of-allah";
import { setNamesPace } from "./names-pace";
import { currentProgress, defaultProgress, mergeProgress, reloadProgress, replaceProgress } from "./progress";
import { currentReadingResults, readingResultsActions, type ReadingResults } from "./reading-results";
import type { UserProgress } from "./types";

/**
 * Whose progress is on this device. Two people can share a phone, so:
 * - Practice done signed out joins the first account to sign in.
 * - When someone else signs in, the last person's progress is set aside under
 *   their own key and the newcomer gets theirs. The two are never merged.
 * - Signing out sets progress aside too, so nobody carries on with it.
 */
export const DEVICE_OWNER_KEY = "arabic-amar:progress:owner:v1";
export const SET_ASIDE_KEY_PREFIX = "arabic-amar:progress:person:";

interface SetAside {
  progress: UserProgress;
  reading: ReadingResults;
  namesPace: number;
}

/** Stands in for storage that is blocked or full, until the page is closed. */
const memory = new Map<string, string>();

function read(key: string): string {
  return memory.get(key) ?? deviceStorage().getItem(key) ?? "";
}

/** False when the value would be lost once the page is closed. */
function write(key: string, value: string): boolean {
  try {
    const storage = deviceStorage();
    storage.setItem(key, value);
    if (storage.getItem(key) === value) {
      memory.delete(key);
      return true;
    }
  } catch {
    // Full: keep it in memory below.
  }
  memory.set(key, value);
  return false;
}

/** The account this device's progress belongs to; "" when nobody has signed in. */
function deviceOwner(): string {
  return read(DEVICE_OWNER_KEY);
}

export function ownsDevice(userId: string): boolean {
  return deviceOwner() === userId;
}

function setAside(userId: string): boolean {
  const kept: SetAside = {
    progress: currentProgress(),
    reading: currentReadingResults(),
    namesPace: readNamesPace(deviceStorage()),
  };
  return write(SET_ASIDE_KEY_PREFIX + userId, JSON.stringify(kept));
}

function takeBack(userId: string): SetAside | null {
  try {
    const kept = JSON.parse(read(SET_ASIDE_KEY_PREFIX + userId) || "null") as SetAside | null;
    return kept?.progress?.words && kept.progress.streak && kept.progress.daily ? kept : null;
  } catch {
    return null;
  }
}

function show({ progress, reading, namesPace }: SetAside): void {
  replaceProgress(progress);
  reloadProgress(); // Reads it back the usual way: a new day, repairs, merged cards.
  readingResultsActions.replaceAll(reading ?? {});
  setNamesPace(namesPace);
}

const blank = (): SetAside => ({
  progress: defaultProgress(),
  reading: {},
  namesPace: readNamesPace({ getItem: () => null }),
});

/** Someone is signed in: make sure the progress here is theirs. True if it changed hands. */
export function claimDevice(userId: string): boolean {
  const owner = deviceOwner();
  if (owner === userId) {
    // Another tab may have switched people a moment before this one heard.
    reloadProgress();
    return false;
  }
  const own = takeBack(userId);
  if (owner) {
    setAside(owner);
    show(own ?? blank());
  } else {
    // A guest's reset clears the guest's own practice, never a saved account.
    const guest = { ...currentProgress() };
    delete guest.resetAt;
    if (own) {
      const reading = { ...own.reading };
      for (const [slug, marks] of Object.entries(currentReadingResults())) {
        reading[slug] = { ...reading[slug], ...marks };
      }
      show({ ...own, progress: mergeProgress(guest, own.progress), reading });
    } else if (currentProgress().resetAt) {
      replaceProgress(guest);
    }
  }
  write(DEVICE_OWNER_KEY, userId);
  write(SET_ASIDE_KEY_PREFIX + userId, "");
  return true;
}

/** After signing out: put this person's progress away and start clean. */
export function leaveDevice(): void {
  const owner = deviceOwner();
  // If it can't be kept, leave it in place: the next person still gets their own.
  if (!owner || !setAside(owner)) return;
  show(blank());
  write(DEVICE_OWNER_KEY, "");
}

/** Test-only. */
export function __resetDeviceOwnerForTests(): void {
  memory.clear();
}
