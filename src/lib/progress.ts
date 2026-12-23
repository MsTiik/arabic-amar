"use client";

import { useEffect, useSyncExternalStore } from "react";
import { MERGED_CARD_IDS } from "./merged-cards";
import type { Mastery, Topic, UserProgress, VocabEntry, WordProgress } from "./types";
import { GRADUATING_INTERVAL_DAYS, isDueToday, LEARNING_REPS_TO_GRADUATE, localDateIso, srsOf } from "./srs";

// Pure helpers live in ./srs (server-safe); re-exported so existing
// importers of the progress store keep working.
export { LEARNING_REPS_TO_GRADUATE, learningRepsOf, localDateIso } from "./srs";

export const PROGRESS_STORAGE_KEY = "arabic-amar:progress:v1";
const DEFAULT_DAILY_GOAL = 20;

/** Max cards served by the "Review due cards" deck per day. */
export const DAILY_REVIEW_CAP = 80;
/** Longest a word can disappear for. */
export const MAX_INTERVAL_DAYS = 90;
/** On a lapse the interval shrinks to this fraction (not a full reset). */
const LAPSE_FACTOR = 0.25;

/** Max number of streak freezes the user can have banked at once. */
export const MAX_FREEZES = 2;
/** Freeze refills every N days of activity (capped at MAX_FREEZES). */
const FREEZE_REGEN_DAYS = 7;

const isoDate = localDateIso;

function todayIso(): string {
  return isoDate(new Date());
}

/** Whole calendar days from `a` to `b` (both YYYY-MM-DD). Both sides are
 *  parsed as UTC midnight so daylight-saving shifts can't skew the gap. */
function daysBetween(a: string, b: string): number {
  const ms = new Date(`${b}T00:00:00Z`).getTime() - new Date(`${a}T00:00:00Z`).getTime();
  return Math.round(ms / (1000 * 60 * 60 * 24));
}

export function defaultProgress(): UserProgress {
  const now = new Date().toISOString();
  const today = todayIso();
  return {
    version: 1,
    startedAt: now,
    streak: {
      count: 0,
      lastDay: "",
      freezesAvailable: MAX_FREEZES,
      lastFreezeRegenAt: today,
    },
    daily: {
      goalCards: DEFAULT_DAILY_GOAL,
      today: { date: today, cardsSeen: 0, correct: 0 },
    },
    words: {},
    topics: {},
  };
}

/** Prefix for backups of a stored record we could not read. */
export const CORRUPT_PROGRESS_KEY_PREFIX = "arabic-amar:progress:corrupt:";

export type ProgressStorageStatus = "ok" | "save-failed";

let storageStatus: ProgressStorageStatus = "ok";
/** True when the stored record could not be read *and* could not be backed
 *  up. Saving would then destroy the only copy, so writes are skipped. */
let writesBlocked = false;

/** Copy an unreadable record aside before we fall back to a blank one, so a
 *  single bad write can never permanently wipe a learner's progress. */
function backUpUnreadable(raw: string): void {
  try {
    const storage = window.localStorage;
    for (let i = 0; i < storage.length; i++) {
      const key = storage.key(i);
      if (key?.startsWith(CORRUPT_PROGRESS_KEY_PREFIX) && storage.getItem(key) === raw) return;
    }
    storage.setItem(`${CORRUPT_PROGRESS_KEY_PREFIX}${Date.now()}`, raw);
  } catch {
    writesBlocked = true;
  }
}

function isUsableProgress(value: unknown): value is UserProgress {
  if (!value || typeof value !== "object") return false;
  const p = value as Partial<UserProgress>;
  return (
    p.version === 1 &&
    !!p.streak &&
    typeof p.streak === "object" &&
    !!p.daily &&
    typeof p.daily === "object" &&
    !!p.daily.today &&
    !!p.words &&
    typeof p.words === "object" &&
    !!p.topics &&
    typeof p.topics === "object"
  );
}

const countOr = (value: unknown, fallback: number): number =>
  typeof value === "number" && Number.isFinite(value) && value >= 0 ? value : fallback;
const dateOr = (value: unknown, fallback: string): string =>
  typeof value === "string" && !Number.isNaN(Date.parse(value)) ? value : fallback;

/** Repair damaged parts of a readable record in place, so one bad word can't
 *  crash every page. Undamaged values are left exactly as they are. */
function repair(p: UserProgress): void {
  p.startedAt = dateOr(p.startedAt, new Date().toISOString());
  p.streak.count = countOr(p.streak.count, 0);
  p.streak.lastDay = dateOr(p.streak.lastDay, "");
  p.daily.goalCards = countOr(p.daily.goalCards, 0) || DEFAULT_DAILY_GOAL;
  p.daily.today.cardsSeen = countOr(p.daily.today.cardsSeen, 0);
  p.daily.today.correct = countOr(p.daily.today.correct, 0);
  for (const [id, word] of Object.entries(p.words)) {
    if (!word || typeof word !== "object") {
      delete p.words[id];
      continue;
    }
    word.attempts = countOr(word.attempts, 1);
    word.correct = countOr(word.correct, 0);
    word.streak = countOr(word.streak, 0);
    word.mastery = Math.min(3, Math.floor(countOr(word.mastery, 0))) as Mastery;
    word.lastSeen = dateOr(word.lastSeen, new Date(0).toISOString());
    word.nextDue = dateOr(word.nextDue, new Date(0).toISOString());
  }
  for (const [slug, topic] of Object.entries(p.topics)) {
    if (!topic || typeof topic !== "object") delete p.topics[slug];
  }
}

/** A new day starts the daily count again. */
function startOfDay(p: UserProgress): UserProgress {
  const date = todayIso();
  if (p.daily.today.date === date) return p;
  return { ...p, daily: { ...p.daily, today: { date, cardsSeen: 0, correct: 0 } } };
}

function loadFromStorage(): UserProgress {
  if (typeof window === "undefined") return defaultProgress();
  let raw: string | null;
  try {
    raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
  } catch {
    // Storage is unavailable (e.g. blocked by the browser): run in memory.
    return defaultProgress();
  }
  if (!raw) return defaultProgress();
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!isUsableProgress(parsed)) {
      backUpUnreadable(raw);
      return defaultProgress();
    }
    repair(parsed);
    // Migrate older v1 records that pre-date the streak-freeze fields.
    if (parsed.streak.freezesAvailable === undefined) {
      parsed.streak.freezesAvailable = MAX_FREEZES;
    }
    if (!parsed.streak.lastFreezeRegenAt) {
      parsed.streak.lastFreezeRegenAt = todayIso();
    }
    carryOverMergedCards(parsed.words);
    return startOfDay(parsed);
  } catch {
    backUpUnreadable(raw);
    return defaultProgress();
  }
}

function setStorageStatus(next: ProgressStorageStatus): void {
  if (storageStatus === next) return;
  storageStatus = next;
  for (const l of statusListeners) l();
}

function saveToStorage(p: UserProgress): void {
  if (typeof window === "undefined") return;
  if (writesBlocked) {
    setStorageStatus("save-failed");
    return;
  }
  try {
    window.localStorage.setItem(PROGRESS_STORAGE_KEY, JSON.stringify(p));
    setStorageStatus("ok");
  } catch {
    // Quota exceeded or storage disabled (private mode). Keep the in-memory
    // copy so the session carries on, and let the UI tell the learner.
    setStorageStatus("save-failed");
  }
}

let persistRequested = false;
/** Ask the browser to treat this site's storage as persistent, which makes
 *  Safari/iOS far less likely to evict a guest's progress after 7 days. */
function requestPersistentStorage(): void {
  if (persistRequested || typeof navigator === "undefined") return;
  persistRequested = true;
  try {
    void navigator.storage?.persist?.().catch(() => undefined);
  } catch {
    // Unsupported: nothing to do.
  }
}

type Listener = () => void;
const listeners = new Set<Listener>();
const statusListeners = new Set<Listener>();
let cached: UserProgress | null = null;

/** The latest progress, for code outside React's render. */
export function currentProgress(): UserProgress {
  return getSnapshot();
}

function getSnapshot(): UserProgress {
  if (cached) return cached;
  cached = loadFromStorage();
  return cached;
}

// `useSyncExternalStore` requires `getServerSnapshot` to return a stable
// reference; returning a fresh object each call triggers the
// "getServerSnapshot should be cached" infinite-loop warning and causes
// React to re-render forever during hydration.
let serverSnapshot: UserProgress | null = null;
function getServerSnapshot(): UserProgress {
  if (!serverSnapshot) serverSnapshot = defaultProgress();
  return serverSnapshot;
}

function subscribe(l: Listener): () => void {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

function update(mutator: (p: UserProgress) => UserProgress | void): void {
  const current = getSnapshot();
  const draft: UserProgress = JSON.parse(JSON.stringify(current));
  const result = mutator(draft);
  const next = result ?? draft;
  cached = next;
  saveToStorage(next);
  for (const l of listeners) l();
}

export function useProgress(): UserProgress {
  return useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);
}

function subscribeStatus(l: Listener): () => void {
  statusListeners.add(l);
  return () => {
    statusListeners.delete(l);
  };
}

/** "save-failed" when the last write to this device's storage did not stick. */
export function useProgressStorageStatus(): ProgressStorageStatus {
  return useSyncExternalStore(
    subscribeStatus,
    () => storageStatus,
    () => "ok",
  );
}

/** Test-only: reset module state between cases. */
export function __resetProgressStoreForTests(): void {
  cached = null;
  storageStatus = "ok";
  writesBlocked = false;
  persistRequested = false;
}

/**
 * Listen to cross-tab `storage` events so two open tabs stay in sync.
 * Mounted from the root layout; safe to be a no-op on the server.
 */
export function useProgressStorageSync(): void {
  useEffect(() => {
    if (typeof window === "undefined") return;
    const handler = (e: StorageEvent) => {
      if (e.key !== PROGRESS_STORAGE_KEY) return;
      cached = loadFromStorage();
      for (const l of listeners) l();
    };
    // A page left open overnight still shows yesterday's count.
    const checkDay = () => {
      const next = startOfDay(getSnapshot());
      if (next === cached) return;
      cached = next;
      for (const l of listeners) l();
    };
    const timer = window.setInterval(checkDay, 60_000);
    window.addEventListener("storage", handler);
    document.addEventListener("visibilitychange", checkDay);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("storage", handler);
      document.removeEventListener("visibilitychange", checkDay);
    };
  }, []);
}

function masteryFromProgress(streak: number, attempts: number): Mastery {
  if (attempts === 0) return 0;
  if (streak >= 5) return 3;
  if (streak >= 3) return 2;
  if (streak >= 1) return 1;
  return 0;
}

function defaultWord(): WordProgress {
  return {
    attempts: 0,
    correct: 0,
    streak: 0,
    mastery: 0,
    lastSeen: new Date(0).toISOString(),
    nextDue: new Date().toISOString(),
    intervalDays: 1,
    learningReps: 0,
  };
}

function isGraduated(word: WordProgress): boolean {
  return srsOf(word).learningReps >= LEARNING_REPS_TO_GRADUATE;
}

/** Anki-style scheduling with leniency buffers:
 *  - Learning phase: a word must be answered correctly on
 *    LEARNING_REPS_TO_GRADUATE distinct days (1d/2d gaps) before its
 *    interval starts growing — one lucky guess can't send it away for weeks.
 *  - Review phase: interval grows ~2× while young, ~2.5× once ≥ 2 weeks,
 *    capped at MAX_INTERVAL_DAYS. Repeat correct answers on the same day
 *    never advance steps or grow the interval.
 *  - Lapse: a wrong answer makes the word due again immediately, shrinks the
 *    interval to LAPSE_FACTOR of its value, and sends a graduated word back
 *    through one learning day before its (reduced) interval resumes.
 *  Exported for unit tests; the runtime caller is `recordAttempt`. */
export function scheduleWord(word: WordProgress, correct: boolean, now: Date = new Date()): void {
  const srs = srsOf(word);
  let { intervalDays, learningReps } = srs;
  const today = isoDate(now);

  if (!correct) {
    intervalDays = Math.max(1, Math.round(intervalDays * LAPSE_FACTOR));
    if (learningReps >= LEARNING_REPS_TO_GRADUATE) {
      learningReps = LEARNING_REPS_TO_GRADUATE - 1;
    }
    word.intervalDays = intervalDays;
    word.learningReps = learningReps;
    word.nextDue = now.toISOString();
    return;
  }

  const firstCorrectToday = word.lastCorrectDay !== today;
  if (learningReps < LEARNING_REPS_TO_GRADUATE) {
    if (firstCorrectToday) learningReps += 1;
    if (learningReps >= LEARNING_REPS_TO_GRADUATE) {
      // Graduation: resume at least the graduating interval; a relearned
      // word keeps its (lapse-reduced) interval if that's larger.
      intervalDays = Math.max(GRADUATING_INTERVAL_DAYS, intervalDays);
      word.nextDue = new Date(now.getTime() + intervalDays * 86400000).toISOString();
    } else {
      const dueDays = learningReps <= 1 ? 1 : 2;
      word.nextDue = new Date(now.getTime() + dueDays * 86400000).toISOString();
    }
  } else {
    if (firstCorrectToday) {
      const growth = intervalDays < 14 ? 2 : 2.5;
      intervalDays = Math.min(
        MAX_INTERVAL_DAYS,
        Math.max(intervalDays + 1, Math.round(intervalDays * growth)),
      );
    }
    word.nextDue = new Date(now.getTime() + intervalDays * 86400000).toISOString();
  }
  word.intervalDays = intervalDays;
  word.learningReps = learningReps;
  word.lastCorrectDay = today;
}

type Streak = UserProgress["streak"];

/** One streak from two devices. Days practised on either count, but a streak
 *  that was already broken when the later one began stays broken. */
function mergeStreak(a: Streak, b: Streak): Streak {
  if (!a.lastDay) return b.lastDay ? b : a;
  if (!b.lastDay) return a;
  if (a.lastDay === b.lastDay) {
    const [longer, other] = a.count >= b.count ? [a, b] : [b, a];
    return {
      ...longer,
      freezesAvailable: Math.min(longer.freezesAvailable ?? MAX_FREEZES, other.freezesAvailable ?? MAX_FREEZES),
    };
  }
  const [earlier, later] = a.lastDay < b.lastDay ? [a, b] : [b, a];
  const usedDayOff = (later.lastFreezeConsumedAt ?? "") > earlier.lastDay;
  // Practice days the later device must have for the two to join up.
  const daysBetweenThem = daysBetween(earlier.lastDay, later.lastDay) - (usedDayOff ? 1 : 0);
  if (later.count < daysBetweenThem) return later;
  return { ...later, count: Math.max(later.count, earlier.count + daysBetweenThem) };
}

/** What is left of a record once everything up to a reset is dropped. */
function sinceReset(p: UserProgress, resetAt: string): UserProgress {
  if (p.resetAt === resetAt) return p;
  const resetTime = new Date(resetAt).getTime();
  const resetDay = localDateIso(new Date(resetAt));
  const isAfter = (iso: string | undefined) => new Date(iso ?? 0).getTime() > resetTime;
  const fresh = defaultProgress();
  const words = Object.fromEntries(Object.entries(p.words).filter(([, word]) => isAfter(word.lastSeen)));
  const kept: UserProgress = {
    ...fresh,
    resetAt,
    startedAt: resetAt,
    words,
    topics: Object.fromEntries(Object.entries(p.topics).filter(([, topic]) => isAfter(topic.lastVisited))),
  };
  if (Object.keys(words).length > 0) {
    const days = daysBetween(resetDay, p.streak.lastDay) + 1;
    kept.streak = { ...p.streak, count: Math.max(1, Math.min(p.streak.count, days)) };
    if (p.daily.today.date > resetDay) kept.daily.today = p.daily.today;
  }
  if (isAfter(p.daily.goalSetAt)) {
    kept.daily.goalCards = p.daily.goalCards;
    kept.daily.goalSetAt = p.daily.goalSetAt;
  }
  if (isAfter(p.newWordSourceSetAt)) {
    kept.newWordSource = p.newWordSource;
    kept.newWordSourceSetAt = p.newWordSourceSetAt;
  }
  return kept;
}

/** The goal chosen last. Older records don't say when; a goal that isn't the
 *  default was chosen by someone, so it beats one that is. */
function mergeGoal(a: UserProgress["daily"], b: UserProgress["daily"]) {
  const useB =
    a.goalSetAt || b.goalSetAt
      ? (b.goalSetAt ?? "") > (a.goalSetAt ?? "")
      : a.goalCards === DEFAULT_DAILY_GOAL;
  const { goalCards, goalSetAt } = useB ? b : a;
  return { goalCards, ...(goalSetAt ? { goalSetAt } : {}) };
}

/** Where new words come from: the last choice made on either device. */
function mergeNewWordSource(a: UserProgress, b: UserProgress) {
  const [newer, older] =
    (b.newWordSourceSetAt ?? "") > (a.newWordSourceSetAt ?? "") ? [b, a] : [a, b];
  const source = newer.newWordSourceSetAt ? newer.newWordSource : (newer.newWordSource ?? older.newWordSource);
  return {
    ...(source ? { newWordSource: source } : {}),
    ...(newer.newWordSourceSetAt ? { newWordSourceSetAt: newer.newWordSourceSetAt } : {}),
  };
}

function dateMax(a: string | undefined, b: string | undefined): string | undefined {
  if (!a) return b;
  if (!b) return a;
  return new Date(a).getTime() >= new Date(b).getTime() ? a : b;
}

function strongerWordProgress(a: WordProgress, b: WordProgress): WordProgress {
  const aSeen = new Date(a.lastSeen).getTime();
  const bSeen = new Date(b.lastSeen).getTime();
  if (aSeen === bSeen) return a.mastery >= b.mastery ? a : b;
  return aSeen > bSeen ? a : b;
}

/** The same word's progress from two records: the latest one, first seen on the earlier day. */
function combineWordProgress(a: WordProgress, b: WordProgress): WordProgress {
  const merged = { ...strongerWordProgress(a, b) };
  const firstSeenDay =
    a.firstSeenDay && b.firstSeenDay
      ? a.firstSeenDay < b.firstSeenDay
        ? a.firstSeenDay
        : b.firstSeenDay
      : (a.firstSeenDay ?? b.firstSeenDay);
  if (firstSeenDay) merged.firstSeenDay = firstSeenDay;
  return merged;
}

/** Give a card the progress saved on a duplicate that was merged into it. The
 *  old record stays, so running this again (or on another device) is harmless. */
function carryOverMergedCards(words: UserProgress["words"]): void {
  for (const [dropped, kept] of Object.entries(MERGED_CARD_IDS)) {
    const old = words[dropped];
    if (!old) continue;
    words[kept] = words[kept] ? combineWordProgress(words[kept], old) : { ...old };
  }
}

export function mergeProgress(localRecord: UserProgress, remoteRecord: UserProgress): UserProgress {
  const resetAt = dateMax(localRecord.resetAt, remoteRecord.resetAt);
  const local = resetAt ? sinceReset(localRecord, resetAt) : localRecord;
  const remote = resetAt ? sinceReset(remoteRecord, resetAt) : remoteRecord;
  const startedAt =
    new Date(local.startedAt).getTime() <= new Date(remote.startedAt).getTime()
      ? local.startedAt
      : remote.startedAt;
  const sameDay = local.daily.today.date === remote.daily.today.date;
  const today = sameDay
    ? {
        date: local.daily.today.date,
        cardsSeen: Math.max(local.daily.today.cardsSeen, remote.daily.today.cardsSeen),
        correct: Math.max(local.daily.today.correct, remote.daily.today.correct),
        dueSeen: Math.max(local.daily.today.dueSeen ?? 0, remote.daily.today.dueSeen ?? 0),
      }
    : local.daily.today.date > remote.daily.today.date
      ? local.daily.today
      : remote.daily.today;
  const words: UserProgress["words"] = { ...local.words };
  for (const [id, word] of Object.entries(remote.words)) {
    words[id] = words[id] ? combineWordProgress(words[id], word) : word;
  }
  carryOverMergedCards(words);
  const topics: UserProgress["topics"] = { ...local.topics };
  for (const [slug, remoteTopic] of Object.entries(remote.topics)) {
    const localTopic = topics[slug];
    if (
      !localTopic ||
      new Date(remoteTopic.lastVisited).getTime() > new Date(localTopic.lastVisited).getTime()
    ) {
      topics[slug] = remoteTopic;
    }
  }
  return {
    version: 1,
    startedAt,
    streak: mergeStreak(local.streak, remote.streak),
    daily: { ...mergeGoal(local.daily, remote.daily), today },
    words,
    topics,
    ...mergeNewWordSource(local, remote),
    ...(resetAt ? { resetAt } : {}),
  };
}

/** Pick up what is stored now, if another tab changed it since this one last looked. */
export function reloadProgress(): void {
  // Storage refused the last save, so what is in memory is the newer copy.
  if (storageStatus === "save-failed") return;
  try {
    const raw = window.localStorage.getItem(PROGRESS_STORAGE_KEY);
    if (!raw || (cached && raw === JSON.stringify(cached))) return;
  } catch {
    return;
  }
  cached = loadFromStorage();
  for (const l of listeners) l();
}

export function replaceProgress(next: UserProgress): void {
  cached = next;
  saveToStorage(next);
  for (const l of listeners) l();
}

function addDaysIso(iso: string, days: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  // Pure calendar arithmetic: read the date back in UTC, the zone it was built in.
  return d.toISOString().slice(0, 10);
}

/** Refill freeze budget by 1 for every FREEZE_REGEN_DAYS that have elapsed
 *  since `lastFreezeRegenAt`, capped at MAX_FREEZES. The regen clock always
 *  advances by `grants * FREEZE_REGEN_DAYS` days even if the budget was
 *  full and no freezes were actually added — otherwise a user at MAX_FREEZES
 *  would build up "hidden" credit and instantly refill the moment they
 *  consumed a freeze, defeating the 7-day cooldown.
 *
 *  Exported for unit tests; callers in this module use `recordStreakOn`. */
export function regenFreezesOn(p: UserProgress, today: string): void {
  const last = p.streak.lastFreezeRegenAt || today;
  const elapsed = Math.max(0, daysBetween(last, today));
  if (elapsed < FREEZE_REGEN_DAYS) return;
  const grants = Math.floor(elapsed / FREEZE_REGEN_DAYS);
  const current = p.streak.freezesAvailable ?? 0;
  const next = Math.min(MAX_FREEZES, current + grants);
  p.streak.freezesAvailable = next;
  p.streak.lastFreezeRegenAt = addDaysIso(last, grants * FREEZE_REGEN_DAYS);
}

/** Pure (modulo mutation of `p`) streak update for an arbitrary "today".
 *  Exported for unit tests. The runtime caller passes `todayIso()`. */
export function recordStreakOn(p: UserProgress, today: string): void {
  if (p.streak.lastDay === today) return;

  regenFreezesOn(p, today);

  if (!p.streak.lastDay) {
    p.streak.count = 1;
    p.streak.lastDay = today;
    return;
  }
  const gap = daysBetween(p.streak.lastDay, today);
  if (gap === 1) {
    p.streak.count += 1;
    p.streak.lastDay = today;
    return;
  }
  if (gap > 1) {
    // A freeze rescues a single missed day. We don't auto-burn multiple
    // freezes for longer absences — that defeats the "you need to keep
    // showing up" intent of streaks.
    const haveFreeze = (p.streak.freezesAvailable ?? 0) > 0;
    if (gap === 2 && haveFreeze) {
      p.streak.freezesAvailable = (p.streak.freezesAvailable ?? 0) - 1;
      p.streak.lastFreezeConsumedAt = today;
      p.streak.count += 1;
      p.streak.lastDay = today;
      return;
    }
    p.streak.count = 1;
    p.streak.lastDay = today;
  }
}

/** The streak to show: 0 once it can no longer be carried on, rather than the
 *  old number until the next answer resets it. */
export function liveStreak(p: UserProgress, today: string = todayIso()): number {
  if (!p.streak.lastDay || p.streak.lastDay >= today) return p.streak.count;
  const ifPractisedToday: UserProgress = { ...p, streak: { ...p.streak } };
  recordStreakOn(ifPractisedToday, today);
  return ifPractisedToday.streak.count > p.streak.count ? p.streak.count : 0;
}

/** Count one answered card toward today's goal and the streak. */
function countToday(p: UserProgress, correct: boolean, dueReview = false): void {
  const today = todayIso();
  if (p.daily.today.date !== today) {
    p.daily.today = { date: today, cardsSeen: 0, correct: 0, dueSeen: 0 };
  }
  p.daily.today.cardsSeen += 1;
  if (correct) p.daily.today.correct += 1;
  if (dueReview) p.daily.today.dueSeen = (p.daily.today.dueSeen ?? 0) + 1;
}

export const progressActions = {
  /** Mark that the user attempted a card. Pass `correct=true` for a correct
   *  answer, and `dueReview=true` when the card came from the due deck so it
   *  counts toward the daily review cap. Pass `countInDaily=false` to update
   *  the word without touching today's daily counters (e.g. the second word
   *  of a paired answer that should count once). */
  recordAttempt(
    wordId: string,
    correct: boolean,
    opts?: { dueReview?: boolean; countInDaily?: boolean },
  ): void {
    update((p) => {
      const today = todayIso();
      if (opts?.countInDaily !== false) countToday(p, correct, opts?.dueReview);

      // firstSeenDay is stamped only when the record is first created;
      // legacy records without it count as "not introduced today".
      const word = p.words[wordId] ?? { ...defaultWord(), firstSeenDay: today };
      word.attempts += 1;
      if (correct) {
        word.correct += 1;
        word.streak += 1;
      } else {
        word.streak = 0;
      }
      word.lastSeen = new Date().toISOString();
      word.mastery = masteryFromProgress(word.streak, word.attempts);
      scheduleWord(word, correct);
      p.words[wordId] = word;

      // Streak counter only ticks once per day, when at least one attempt is made.
      recordStreakOn(p, today);
    });
    requestPersistentStorage();
  },

  /** An answer that isn't about one word (matching, ordering, letters): it
   *  counts as practice today but changes no word's mastery. */
  recordPractice(correct: boolean): void {
    update((p) => {
      countToday(p, correct);
      recordStreakOn(p, todayIso());
    });
    requestPersistentStorage();
  },

  setNewWordSource(source: string): void {
    update((p) => {
      if (source === DEFAULT_NEW_WORD_SOURCE) delete p.newWordSource;
      else p.newWordSource = source;
      p.newWordSourceSetAt = new Date().toISOString();
    });
  },

  setDailyGoal(goal: number): void {
    update((p) => {
      p.daily.goalCards = Math.max(1, Math.min(200, Math.round(goal)));
      p.daily.goalSetAt = new Date().toISOString();
    });
  },

  visitTopic(slug: string): void {
    update((p) => {
      p.topics[slug] = { lastVisited: new Date().toISOString() };
    });
  },

  reset(): void {
    update(() => ({ ...defaultProgress(), resetAt: new Date().toISOString() }));
  },
};

/** Compute the mastery distribution for a set of words. */
export function summarizeMastery(
  progress: UserProgress,
  wordIds: string[],
): { total: number; started: number; mastered: number; familiar: number; learning: number; new: number } {
  let started = 0,
    mastered = 0,
    familiar = 0,
    learning = 0,
    fresh = 0;
  for (const id of wordIds) {
    const m = progress.words[id]?.mastery ?? 0;
    if (progress.words[id]) started++;
    if (m === 3) mastered++;
    else if (m === 2) familiar++;
    else if (m === 1) learning++;
    else fresh++;
  }
  return { total: wordIds.length, started, mastered, familiar, learning, new: fresh };
}

export function topicProgressFraction(
  progress: UserProgress,
  wordIds: string[],
): number {
  if (wordIds.length === 0) return 0;
  let score = 0;
  for (const id of wordIds) {
    const m = progress.words[id]?.mastery ?? 0;
    score += m / 3;
  }
  return Math.min(1, score / wordIds.length);
}

/** Word IDs whose saved `nextDue` date is today or earlier. */
export function getDueWords(
  progress: UserProgress,
  allWordIds: string[],
): string[] {
  const now = new Date();
  return allWordIds.filter((id) => {
    const w = progress.words[id];
    return !w || isDueToday(w.nextDue, now); // never seen → always due
  });
}

export function getMistakeWords(progress: UserProgress, allWordIds: string[]): string[] {
  return allWordIds.filter((id) => {
    const w = progress.words[id];
    if (!w) return false;
    return w.attempts > 0 && w.streak === 0 && w.mastery < 2;
  });
}

export interface DailyPathStep {
  id: "due" | "weak" | "new" | "lesson";
  title: string;
  description: string;
  count: number;
  href: string;
  status: "ready" | "complete";
}

export interface DailyPathPlan {
  dueCount: number;
  weakCount: number;
  newCount: number;
  nextTopic?: Topic;
  nextTopicNewCount: number;
  steps: DailyPathStep[];
}

function activeVocab(vocab: VocabEntry[]): VocabEntry[] {
  return vocab.filter((v) => !v.isExtra);
}

export function topicNewCount(
  progress: UserProgress,
  vocab: VocabEntry[],
  topicSlug: string,
): number {
  return activeVocab(vocab).filter(
    (v) => v.topicSlugs.includes(topicSlug) && !progress.words[v.id],
  ).length;
}

/** Where new words come from when the learner hasn't chosen: every lesson, in course order. */
export const DEFAULT_NEW_WORD_SOURCE = "all";

const isLevelTwoTopicSlug = (slug: string) => slug.startsWith("level-2-");

/** Does a word belong to the chosen new-word source ("all", "level-1", "level-2" or a topic slug)? */
export function matchesNewWordSource(entry: VocabEntry, source: string | undefined): boolean {
  if (!source || source === DEFAULT_NEW_WORD_SOURCE) return true;
  if (source === "level-2") return entry.topicSlugs.some(isLevelTwoTopicSlug);
  if (source === "level-1") return entry.topicSlugs.some((slug) => !isLevelTwoTopicSlug(slug));
  return entry.topicSlugs.includes(source);
}

function matchesTopicSource(topic: Topic, source: string | undefined): boolean {
  if (!source || source === DEFAULT_NEW_WORD_SOURCE) return true;
  if (source === "level-2") return isLevelTwoTopicSlug(topic.slug);
  if (source === "level-1") return !isLevelTwoTopicSlug(topic.slug);
  return topic.slug === source;
}

/** Unseen words, in course order, from the learner's chosen source. */
export function getNewWordIds(
  progress: UserProgress,
  vocab: VocabEntry[],
  source: string | undefined = progress.newWordSource,
): string[] {
  return activeVocab(vocab)
    .filter((v) => !progress.words[v.id] && matchesNewWordSource(v, source))
    .map((v) => v.id);
}

function newWordSourceSuffix(source: string | undefined, topics: Topic[]): string {
  if (!source || source === DEFAULT_NEW_WORD_SOURCE) return "";
  if (source === "level-1") return " from Level 1";
  if (source === "level-2") return " from Level 2";
  const topic = topics.find((candidate) => candidate.slug === source);
  return topic ? ` from ${topic.name}` : "";
}

/** Where a topic's lesson lives. */
export function topicHref(topic: Pick<Topic, "slug" | "href">): string {
  return topic.href ?? `/topics/${topic.slug}`;
}

/** Due words for the review deck, prioritized and capped at
 *  DAILY_REVIEW_CAP per day: still-learning words first (they're the ones
 *  actually being acquired), then the most-overdue graduated words. */
export function getDueStudyWordIds(progress: UserProgress, vocab: VocabEntry[]): string[] {
  const activeWordIds = activeVocab(vocab).map((v) => v.id);
  const due = getDueWords(progress, activeWordIds).filter((id) => progress.words[id]);
  due.sort((a, b) => {
    const wa = progress.words[a];
    const wb = progress.words[b];
    const ga = isGraduated(wa) ? 1 : 0;
    const gb = isGraduated(wb) ? 1 : 0;
    if (ga !== gb) return ga - gb;
    return new Date(wa.nextDue).getTime() - new Date(wb.nextDue).getTime();
  });
  const doneToday =
    progress.daily.today.date === todayIso() ? (progress.daily.today.dueSeen ?? 0) : 0;
  const remaining = Math.max(0, DAILY_REVIEW_CAP - doneToday);
  return due.slice(0, remaining);
}

export function getWeakWordIds(progress: UserProgress, vocab: VocabEntry[]): string[] {
  return getMistakeWords(
    progress,
    activeVocab(vocab).map((v) => v.id),
  );
}

export function getNextTopic(
  progress: UserProgress,
  vocab: VocabEntry[],
  topics: Topic[],
): Topic | undefined {
  return [...topics]
    .sort((a, b) => a.order - b.order)
    .find(
      (topic) =>
        matchesTopicSource(topic, progress.newWordSource) &&
        topicNewCount(progress, vocab, topic.slug) > 0,
    );
}

export function buildDailyPathPlan(
  progress: UserProgress,
  vocab: VocabEntry[],
  topics: Topic[],
): DailyPathPlan {
  const dueIds = getDueStudyWordIds(progress, vocab);
  const weakIds = getWeakWordIds(progress, vocab);
  const newIds = getNewWordIds(progress, vocab);
  const nextTopic = getNextTopic(progress, vocab, topics);
  const nextTopicNewCount = nextTopic ? topicNewCount(progress, vocab, nextTopic.slug) : 0;

  const steps: DailyPathStep[] = [
    {
      id: "due",
      title: "Review due cards",
      description:
        dueIds.length > 0
          ? "Start with words scheduled for review today."
          : "No scheduled reviews yet.",
      count: dueIds.length,
      href: "/practice?deck=due",
      status: dueIds.length > 0 ? "ready" : "complete",
    },
    {
      id: "weak",
      title: "Fix weak words",
      description:
        weakIds.length > 0
          ? "Repair words you recently missed before adding more."
          : "No weak words right now.",
      count: weakIds.length,
      href: "/practice?deck=weak",
      status: weakIds.length > 0 ? "ready" : "complete",
    },
    {
      id: "new",
      title: "Add new words",
      description:
        newIds.length > 0
          ? `Introduce a small set of unseen vocabulary${newWordSourceSuffix(progress.newWordSource, topics)}.`
          : progress.newWordSource && progress.newWordSource !== DEFAULT_NEW_WORD_SOURCE
            ? "Every word from your chosen deck has been introduced."
            : "All core words have been introduced.",
      count: newIds.length,
      href: "/practice?deck=new",
      status: newIds.length > 0 ? "ready" : "complete",
    },
  ];

  if (nextTopic) {
    steps.push({
      id: "lesson",
      title: `Continue ${nextTopic.name}`,
      description: `${nextTopicNewCount} new word${nextTopicNewCount === 1 ? "" : "s"} left in this lesson.`,
      count: nextTopicNewCount,
      href: topicHref(nextTopic),
      status: "ready",
    });
  }

  return {
    dueCount: dueIds.length,
    weakCount: weakIds.length,
    newCount: newIds.length,
    nextTopic,
    nextTopicNewCount,
    steps,
  };
}
