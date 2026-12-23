import { isDueToday } from "./srs";
import { isNewWordQuestion, teachFirst } from "./teach-first";
import type { ExerciseDeck, UserProgress, VocabEntry } from "./types";

/** Sessions this short are finished far more often than long ones. */
export const SESSION_CARD_LIMIT = 12;

interface SessionOptions {
  /** Quizzes: the words to show before they are asked about for the first time. */
  teach?: VocabEntry[];
  /** Leave out words that were practised and aren't due again yet. */
  waitingOnly?: boolean;
  now?: Date;
}

/**
 * Cut a deck down to one short session: words due for review first (longest
 * overdue leading), then words not started yet in the deck's order, then the
 * rest, soonest due first. With `teach`, a new word takes two of the cards,
 * one to meet it and one to answer it. A deck already short enough keeps its
 * own order.
 */
export function shortSession(
  deck: ExerciseDeck,
  progress: UserProgress,
  { teach, waitingOnly = false, now = new Date() }: SessionOptions = {},
): ExerciseDeck {
  const rank = (wordId: string | undefined): [group: number, due: number] => {
    const word = wordId ? progress.words[wordId] : undefined;
    if (!word) return [1, 0];
    const due = new Date(word.nextDue).getTime();
    return isDueToday(word.nextDue, now) ? [0, due] : [2, due];
  };
  const cost = (question: ExerciseDeck["questions"][number]) =>
    teach && isNewWordQuestion(question, progress) ? 2 : 1;

  let questions = waitingOnly
    ? deck.questions.filter((question) => rank(question.wordId)[0] < 2)
    : deck.questions;
  if (questions.reduce((sum, question) => sum + cost(question), 0) > SESSION_CARD_LIMIT) {
    const ranked = questions
      .map((question) => ({ question, rank: rank(question.wordId) }))
      .sort((a, b) => a.rank[0] - b.rank[0] || a.rank[1] - b.rank[1]);
    questions = [];
    let cards = 0;
    for (const { question } of ranked) {
      cards += cost(question);
      if (cards > SESSION_CARD_LIMIT) break;
      questions.push(question);
    }
  }
  if (teach && questions.some((question) => isNewWordQuestion(question, progress))) {
    questions = teachFirst(questions, teach, progress);
  }
  return questions === deck.questions ? deck : { ...deck, questions };
}
