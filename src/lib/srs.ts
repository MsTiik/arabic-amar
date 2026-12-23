// Pure SRS/date helpers shared by the client progress store and by modules
// that are also reachable from server code (e.g. names-of-allah.ts via the
// vocabulary bank). Keep this file free of "use client" and React.
import type { WordProgress } from "./types";

/** Distinct correct-answer days required before a word graduates from the
 *  learning phase into growing review intervals. Guards against a single
 *  lucky multiple-choice guess launching a word into long intervals. */
export const LEARNING_REPS_TO_GRADUATE = 3;
/** Interval (days) a word graduates with. */
export const GRADUATING_INTERVAL_DAYS = 4;

/** The learner's *local* calendar date as YYYY-MM-DD. Streaks, the daily
 *  goal and same-day SRS checks all key off this, so a "day" starts at the
 *  learner's own midnight rather than at UTC midnight. */
export function localDateIso(d: Date = new Date()): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Is a word ready to review today? Days, not hours: a word due "tomorrow" is
 *  ready all of tomorrow, even if tomorrow's practice is earlier than today's.
 *  An unreadable date counts as ready. */
export function isDueToday(nextDue: string, now: Date = new Date()): boolean {
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime();
  return !(new Date(nextDue).getTime() >= endOfToday);
}

/** Derive graduated-SRS fields for records saved before they existed,
 *  based on the legacy mastery ladder (0/1/3/7-day offsets). */
export function srsOf(word: WordProgress): { intervalDays: number; learningReps: number } {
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
