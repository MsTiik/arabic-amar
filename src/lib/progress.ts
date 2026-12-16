"use client";

import { useEffect, useSyncExternalStore } from "react";
import type { Mastery, Topic, UserProgress, VocabEntry, WordProgress } from "./types";

export const PROGRESS_STORAGE_KEY = "arabic-amar:progress:v1";
const DEFAULT_DAILY_GOAL = 20;

/** Max cards served by the "Review due cards" deck per day. */
export const DAILY_REVIEW_CAP = 80;
/** Distinct correct-answer days required before a word graduates from the
 *  learning phase into growing review intervals. Guards against a single
 *  lucky multiple-choice guess launching a word into long intervals. */
export const LEARNING_REPS_TO_GRADUATE = 3;
/** Interval (days) a word graduates with. */
const GRADUATING_INTERVAL_DAYS = 4;
/** Longest a word can disappear for. */
export const MAX_INTERVAL_DAYS = 90;
/** On a lapse the interval shrinks to this fraction (not a full reset). */
const LAPSE_FACTOR = 0.25;

/** Max number of streak freezes the user can have banked at once. */
export const MAX_FREEZES = 2;
/** Freeze refills every N days of activity (capped at MAX_FREEZES). */
const FREEZE_REGEN_DAYS = 7;

/** The learner's *local* calendar date as YYYY-MM-DD. Streaks, the daily
 *  goal and same-day SRS checks all key off this, so a "day" starts at the
 *  learner's own midnight rather than at UTC midnight. */
export function localDateIso(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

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

function defaultProgress(): UserProgress {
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
    // Roll over the per-day counter when a new day begins
    if (parsed.daily.today.date !== todayIso()) {
      parsed.daily.today = { date: todayIso(), cardsSeen: 0, correct: 0 };
    }
    // Migrate older v1 records that pre-date the streak-freeze fields.
    if (parsed.streak.freezesAvailable === undefined) {
      parsed.streak.freezesAvailable = MAX_FREEZES;
    }
    if (!parsed.streak.lastFreezeRegenAt) {
      parsed.streak.lastFreezeRegenAt = todayIso();
    }
    return parsed;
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
    window.addEventListener("storage", handler);
    return () => window.removeEventListener("storage", handler);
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

/** Derive graduated-SRS fields for records saved before they existed,
 *  based on the legacy mastery ladder (0/1/3/7-day offsets). */
function srsOf(word: WordProgress): { intervalDays: number; learningReps: number } {
  if (word.intervalDays !== undefined && word.learningReps !== undefined) {
    return { intervalDays: word.intervalDays, learningReps: word.learningReps };
  }
  if (word.mastery >= 2) {
    return {
      intervalDays: word.mastery === 3 ? 7 : GRADUATING_INTERVAL_DAYS,
      learningReps: LEARNING_REPS_TO_GRADUATE,
    };
  }
  return { intervalDays: 1, learningReps: word.streak >= 1 ? 1 : 0 };
}

/** Distinct days correct while learning (legacy records derived from mastery). */
export function learningRepsOf(word: WordProgress): number {
  return srsOf(word).learningReps;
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

export function mergeProgress(local: UserProgress, remote: UserProgress): UserProgress {
  const startedAt =
    new Date(local.startedAt).getTime() <= new Date(remote.startedAt).getTime()
      ? local.startedAt
      : remote.startedAt;
  const daily =
    local.daily.today.date === remote.daily.today.date
      ? {
          goalCards: local.daily.goalCards,
          today: {
            date: local.daily.today.date,
            cardsSeen: Math.max(local.daily.today.cardsSeen, remote.daily.today.cardsSeen),
            correct: Math.max(local.daily.today.correct, remote.daily.today.correct),
            dueSeen: Math.max(local.daily.today.dueSeen ?? 0, remote.daily.today.dueSeen ?? 0),
          },
        }
      : new Date(local.daily.today.date).getTime() >= new Date(remote.daily.today.date).getTime()
        ? local.daily
        : remote.daily;
  const words: UserProgress["words"] = { ...local.words };
  for (const [id, word] of Object.entries(remote.words)) {
    if (!words[id]) {
      words[id] = word;
      continue;
    }
    const localDay = words[id].firstSeenDay;
    const merged = { ...strongerWordProgress(words[id], word) };
    const firstSeenDay =
      localDay && word.firstSeenDay
        ? localDay < word.firstSeenDay
          ? localDay
          : word.firstSeenDay
        : (localDay ?? word.firstSeenDay);
    if (firstSeenDay) merged.firstSeenDay = firstSeenDay;
    words[id] = merged;
  }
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
    streak: {
      count: Math.max(local.streak.count, remote.streak.count),
      lastDay: dateMax(local.streak.lastDay, remote.streak.lastDay) ?? "",
      freezesAvailable: Math.max(
        local.streak.freezesAvailable ?? 0,
        remote.streak.freezesAvailable ?? 0,
      ),
      lastFreezeRegenAt: dateMax(
        local.streak.lastFreezeRegenAt,
        remote.streak.lastFreezeRegenAt,
      ),
      lastFreezeConsumedAt: dateMax(
        local.streak.lastFreezeConsumedAt,
        remote.streak.lastFreezeConsumedAt,
      ),
    },
    daily,
    words,
    topics,
    ...((local.newWordSource ?? remote.newWordSource)
      ? { newWordSource: local.newWordSource ?? remote.newWordSource }
      : {}),
  };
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

function recordStreak(p: UserProgress): void {
  recordStreakOn(p, todayIso());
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
      if (p.daily.today.date !== today) {
        p.daily.today = { date: today, cardsSeen: 0, correct: 0, dueSeen: 0 };
      }
      if (opts?.countInDaily !== false) {
        p.daily.today.cardsSeen += 1;
        if (correct) p.daily.today.correct += 1;
        if (opts?.dueReview) {
          p.daily.today.dueSeen = (p.daily.today.dueSeen ?? 0) + 1;
        }
      }

      const word = p.words[wordId] ?? defaultWord();
      word.firstSeenDay ??= today;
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
      recordStreak(p);
    });
    requestPersistentStorage();
  },

  setNewWordSource(source: string): void {
    update((p) => {
      if (source === DEFAULT_NEW_WORD_SOURCE) delete p.newWordSource;
      else p.newWordSource = source;
    });
  },

  setDailyGoal(goal: number): void {
    update((p) => {
      p.daily.goalCards = Math.max(1, Math.min(200, Math.round(goal)));
    });
  },

  visitTopic(slug: string): void {
    update((p) => {
      p.topics[slug] = { lastVisited: new Date().toISOString() };
    });
  },

  reset(): void {
    update(() => defaultProgress());
  },
};

/** Compute the mastery distribution for a set of words. */
export function summarizeMastery(
  progress: UserProgress,
  wordIds: string[],
): { total: number; mastered: number; familiar: number; learning: number; new: number } {
  let mastered = 0,
    familiar = 0,
    learning = 0,
    fresh = 0;
  for (const id of wordIds) {
    const m = progress.words[id]?.mastery ?? 0;
    if (m === 3) mastered++;
    else if (m === 2) familiar++;
    else if (m === 1) learning++;
    else fresh++;
  }
  return { total: wordIds.length, mastered, familiar, learning, new: fresh };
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

/** Word IDs whose saved `nextDue` date is at or before now. */
export function getDueWords(
  progress: UserProgress,
  allWordIds: string[],
): string[] {
  const now = Date.now();
  return allWordIds.filter((id) => {
    const w = progress.words[id];
    if (!w) return true; // never seen → always due
    if (new Date(w.nextDue).getTime() <= now) return true;
    return false;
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
