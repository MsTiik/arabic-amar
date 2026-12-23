import { isNewWord } from "./teach-first";
import { SESSION_CARD_LIMIT } from "./session-size";
import type { UserProgress, VocabEntry } from "./types";

const DUE_LIMIT = 8;
const MISTAKE_LIMIT = 4;

/**
 * The words for "Today's session": due reviews, then recent mistakes, then new
 * words. A new word takes two cards, one to meet it and one to answer it, so
 * the session stays the same length however many are new. Leftover cards go to
 * words already practised, never to unseen ones.
 */
export function pickTodaysWords({
  vocab,
  progress,
  dueIds,
  mistakeIds,
  newIds,
  extra = [],
}: {
  vocab: readonly VocabEntry[];
  progress: UserProgress;
  dueIds: readonly string[];
  mistakeIds: readonly string[];
  newIds: readonly string[];
  /** Words to fill up with, in the order to try them. */
  extra?: readonly VocabEntry[];
}): VocabEntry[] {
  const picked = new Set<VocabEntry>();
  let cards = 0;
  const add = (words: readonly VocabEntry[], limit = Infinity) => {
    let added = 0;
    for (const word of words) {
      const cost = isNewWord(word.id, progress) ? 2 : 1;
      if (added >= limit) return;
      if (picked.has(word) || cards + cost > SESSION_CARD_LIMIT) continue;
      picked.add(word);
      cards += cost;
      added++;
    }
  };
  const inBank = (ids: readonly string[]) => {
    const wanted = new Set(ids);
    return vocab.filter((word) => wanted.has(word.id));
  };
  add(inBank(dueIds), DUE_LIMIT);
  add(inBank(mistakeIds), MISTAKE_LIMIT);
  add(inBank(newIds));
  add(extra.filter((word) => !isNewWord(word.id, progress)));
  return [...picked];
}
