"use client";

import { useSyncExternalStore } from "react";

import { NAMES_DEFAULT_PACE, NAMES_PACE_STORAGE_KEY, readNamesPace, writeNamesPace } from "@/lib/names-of-allah";

// The learner's "new names per day" choice, kept on this device. Server
// render and hydration see the default; the stored choice after that.

const listeners = new Set<() => void>();
const blockedStorage = {
  getItem: () => null,
  setItem: () => {},
};

/** `window.localStorage` itself throws when storage is blocked in some browsers. */
function storage(): Pick<Storage, "getItem" | "setItem"> {
  try {
    return window.localStorage;
  } catch {
    return blockedStorage;
  }
}
let cached: number | null = null;

function getSnapshot(): number {
  if (cached === null) cached = readNamesPace(storage());
  return cached;
}

function getServerSnapshot(): number {
  return NAMES_DEFAULT_PACE;
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  // Another tab may have changed it, or switched to another person.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== NAMES_PACE_STORAGE_KEY) return;
    cached = null;
    listener();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener("storage", onStorage);
  };
}

export function setNamesPace(pace: number): void {
  cached = pace;
  writeNamesPace(storage(), pace);
  for (const listener of listeners) listener();
}

/** New names per day (3 until stored progress is readable). */
export function useNamesPace(): number {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}
