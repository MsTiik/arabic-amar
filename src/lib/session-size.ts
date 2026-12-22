import type { ExerciseDeck, UserProgress } from "./types";

/** Sessions this short are finished far more often than long ones. */
export const SESSION_CARD_LIMIT = 12;

/**
 * Cut a topic's deck down to one short session: words due for review first
 * (longest overdue leading), then words not started yet in the topic's order,
 * then the rest, soonest due first. A deck already short enough is untouched.
 */
export function shortSession(
  deck: ExerciseDeck,
  progress: UserProgress,
  now: Date = new Date(),
): ExerciseDeck {
  if (deck.questions.length <= SESSION_CARD_LIMIT) return deck;
  const rank = (wordId: string | undefined): [group: number, due: number] => {
    const word = wordId ? progress.words[wordId] : undefined;
    if (!word) return [1, 0];
    const due = new Date(word.nextDue).getTime();
    return due <= now.getTime() ? [0, due] : [2, due];
  };
  const ranked = deck.questions
    .map((question) => ({ question, rank: rank(question.wordId) }))
    .sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1]);
  return { ...deck, questions: ranked.slice(0, SESSION_CARD_LIMIT).map((r) => r.question) };
}

/** Cards in a deck that are due now or not started yet. */
export function countWaiting(
  deck: ExerciseDeck,
  progress: UserProgress,
  now: Date = new Date(),
): number {
  return deck.questions.filter(({ wordId }) => {
    const word = wordId ? progress.words[wordId] : undefined;
    return !word || new Date(word.nextDue).getTime() <= now.getTime();
  }).length;
}
