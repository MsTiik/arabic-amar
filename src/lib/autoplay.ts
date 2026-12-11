"use client";

import { useSyncExternalStore } from "react";

import { getAudioForWord } from "@/lib/audio";
import { playWordUrl, stopWord } from "@/lib/word-player";

// v2: the default changed from off to on, so the old stored value (written
// by many learners who never chose "off" deliberately) is not carried over.
export const AUTOPLAY_STORAGE_KEY = "arabic-amar:autoplay:v2";

/** Whether word pronunciations play automatically during practice
 *  (on flashcard flip / when an answer is revealed). Default on. */
export type AutoplayPreference = "on" | "off";

function isPreference(v: unknown): v is AutoplayPreference {
  return v === "on" || v === "off";
}

function readPreference(): AutoplayPreference {
  if (typeof window === "undefined") return "on";
  try {
    const raw = window.localStorage.getItem(AUTOPLAY_STORAGE_KEY);
    if (isPreference(raw)) return raw;
  } catch {
    /* ignored */
  }
  return "on";
}

const listeners = new Set<() => void>();
let cached: AutoplayPreference | null = null;

function getSnapshot(): AutoplayPreference {
  if (cached) return cached;
  cached = readPreference();
  return cached;
}

function getServerSnapshot(): AutoplayPreference {
  return "on";
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function setPreference(next: AutoplayPreference): void {
  cached = next;
  if (next === "off") stopAutoplay();
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(AUTOPLAY_STORAGE_KEY, next);
    } catch {
      /* localStorage may be unavailable (private mode, etc.) */
    }
  }
  for (const l of listeners) l();
}

export const autoplayActions = {
  toggle(): void {
    setPreference(getSnapshot() === "on" ? "off" : "on");
  },
  set(pref: AutoplayPreference): void {
    setPreference(pref);
  },
};

/** Returns the current autoplay preference, re-rendering when it changes. */
export function useAutoplayPreference(): AutoplayPreference {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

const AUTOPLAY_OWNER = "autoplay";

/**
 * Pronounce an Arabic word if autoplay is on and a recording exists,
 * replacing any word already playing. Silent no-op otherwise.
 */
export function autoplayWord(arabic: string | undefined, delayMs = 0): void {
  if (getSnapshot() !== "on") return;
  if (!arabic) return;
  const entry = getAudioForWord(arabic);
  if (!entry) return;
  playWordUrl(entry.url, AUTOPLAY_OWNER, { delayMs });
}

/** Cut an automatic pronunciation short (e.g. when moving to the next
 *  question). Leaves a word the learner tapped a speaker for alone. */
export function stopAutoplay(): void {
  stopWord(AUTOPLAY_OWNER);
}
