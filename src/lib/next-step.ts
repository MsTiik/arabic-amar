import type { UserProgress } from "./types";

export const NEW_WORDS_PER_SESSION = 10;

export type NextStepPlan =
  | { kind: "missed"; wordIds: string[] }
  | { kind: "new"; wordIds: string[] };

/** What to offer when a session ends: repair misses first, then new words. */
export function planNextStep(missedWordIds: string[], newWordIds: string[]): NextStepPlan | null {
  const missed = [...new Set(missedWordIds)];
  if (missed.length > 0) return { kind: "missed", wordIds: missed };
  if (newWordIds.length > 0) {
    return { kind: "new", wordIds: newWordIds.slice(0, NEW_WORDS_PER_SESSION) };
  }
  return null;
}

export function nextStepLabel(plan: NextStepPlan): string {
  const n = plan.wordIds.length;
  if (plan.kind === "missed") return n === 1 ? "Review the word you missed" : `Review the ${n} you missed`;
  return n === 1 ? "Learn 1 new word" : `Learn ${n} new words`;
}

/** Started words that will be ready for review by the end of tomorrow (local time). */
export function countReadyTomorrow(
  progress: UserProgress,
  wordIds: string[],
  now: Date = new Date(),
): number {
  const endOfTomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 2).getTime();
  return wordIds.filter((id) => {
    const word = progress.words[id];
    return word !== undefined && new Date(word.nextDue).getTime() < endOfTomorrow;
  }).length;
}
