"use client";

import { useSyncExternalStore } from "react";

import { playWithFallback } from "@/lib/audio-prefetch";

/**
 * The one player every word pronunciation goes through: speaker buttons,
 * flashcard flips and the word read out after an answer.
 *
 * Why a single shared element:
 * - Only one word can ever sound at a time, so moving on to the next
 *   question (or tapping another speaker) always cuts the previous word.
 * - Browsers cap live media players per page; one element never hits it.
 * - iOS only lets an element play outside a tap once it has played inside
 *   one. `unlockWordPlayer()` does that on the first tap of a session, so
 *   automatic pronunciation is not silently blocked later.
 *
 * It stays an HTMLAudioElement (not Web Audio) on purpose: iOS mutes Web
 * Audio with the ring/silent switch but not media elements, and a learner
 * expects a pronunciation they asked for to be heard.
 */

export type WordPlayerStatus = "idle" | "loading" | "playing" | "error";

export interface WordPlayerState {
  /** Which caller started the current sound (a speaker button id, "auto"). */
  owner: string | null;
  status: WordPlayerStatus;
}

/** 0.05s of 8 kHz 8-bit silence — just enough for iOS to count the element
 *  as unlocked. A blob: URL, because the site's CSP allows blob: media but
 *  not data: URIs. */
let silentUrl: string | null = null;
function silentWav(): string {
  if (silentUrl) return silentUrl;
  const samples = 400;
  const bytes = new Uint8Array(44 + samples);
  const view = new DataView(bytes.buffer);
  const ascii = (at: number, s: string) =>
    [...s].forEach((c, i) => bytes.set([c.charCodeAt(0)], at + i));
  ascii(0, "RIFF");
  view.setUint32(4, 36 + samples, true);
  ascii(8, "WAVEfmt ");
  view.setUint32(16, 16, true); // fmt chunk size
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, 8000, true); // sample rate
  view.setUint32(28, 8000, true); // byte rate
  view.setUint16(32, 1, true); // block align
  view.setUint16(34, 8, true); // bits per sample
  ascii(36, "data");
  view.setUint32(40, samples, true);
  bytes.fill(128, 44); // 8-bit PCM silence is the midpoint
  silentUrl = URL.createObjectURL(new Blob([bytes], { type: "audio/wav" }));
  return silentUrl;
}

const IDLE: WordPlayerState = { owner: null, status: "idle" };

let element: HTMLAudioElement | null = null;
let unlocked = false;
let token = 0;
let pendingTimer: number | null = null;
let state: WordPlayerState = IDLE;
const listeners = new Set<() => void>();

function setState(next: WordPlayerState): void {
  if (next.owner === state.owner && next.status === state.status) return;
  state = next;
  for (const l of listeners) l();
}

function getElement(): HTMLAudioElement | null {
  if (typeof window === "undefined") return null;
  if (!element) {
    element = new Audio();
    element.preload = "auto";
    element.addEventListener("playing", () => {
      if (state.owner) setState({ owner: state.owner, status: "playing" });
    });
    element.addEventListener("ended", () => setState(IDLE));
  }
  return element;
}

function clearPending(): void {
  if (pendingTimer !== null) {
    window.clearTimeout(pendingTimer);
    pendingTimer = null;
  }
}

/** Call from inside a tap/click handler (e.g. a pointerdown listener). */
export function unlockWordPlayer(): void {
  if (unlocked) return;
  const audio = getElement();
  if (!audio || state.status !== "idle") return;
  unlocked = true;
  audio.muted = true;
  audio.src = silentWav();
  audio
    .play()
    .catch((err: unknown) => {
      // AbortError means a real word replaced the silent clip, which
      // unlocks the element just as well. Anything else: retry next tap.
      if ((err as { name?: string })?.name !== "AbortError") unlocked = false;
    })
    .finally(() => {
      audio.muted = false;
    });
}

/**
 * Play a recording, replacing anything already playing. With `delayMs`, the
 * word starts after that pause unless something else plays or stops first.
 */
export function playWordUrl(
  url: string,
  owner: string,
  { delayMs = 0 }: { delayMs?: number } = {},
): void {
  const audio = getElement();
  if (!audio) return;
  clearPending();
  audio.pause();
  audio.muted = false;
  const mine = ++token;
  setState({ owner, status: "loading" });
  const start = () => {
    pendingTimer = null;
    if (mine !== token) return;
    audio.currentTime = 0;
    playWithFallback(audio, url).catch(() => {
      if (mine === token) setState({ owner, status: "error" });
    });
  };
  if (delayMs > 0) {
    pendingTimer = window.setTimeout(start, delayMs);
  } else {
    start();
  }
}

/** Stop the current word. With `owner`, only if that caller started it. */
export function stopWord(owner?: string): void {
  if (owner !== undefined && state.owner !== owner) return;
  token++;
  clearPending();
  element?.pause();
  setState(IDLE);
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): WordPlayerState {
  return state;
}

function getServerSnapshot(): WordPlayerState {
  return IDLE;
}

/** The player's status as seen by one caller: idle unless it owns the sound. */
export function useWordPlayerStatus(owner: string): WordPlayerStatus {
  const current = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
  return current.owner === owner ? current.status : "idle";
}
