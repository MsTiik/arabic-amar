import {
  getDueStudyWordIds,
  getNewWordIds,
  getWeakWordIds,
} from "./progress";
import type { UserProgress, VocabEntry } from "./types";

export interface HomeWord {
  word: VocabEntry;
  /** One spelling to show large; cards may pair a singular with its plural. */
  arabic: string;
  /** Never practised, so the meaning is shown rather than asked. */
  isNew: boolean;
}

/**
 * The word on the homepage card. It follows the order of today's path, so it
 * comes from the session the main button opens: a due word, else one missed
 * recently, else the next new one. With nothing waiting, any practised word.
 */
export function pickHomeWord(progress: UserProgress, vocab: VocabEntry[]): HomeWord | null {
  const id =
    getDueStudyWordIds(progress, vocab)[0] ??
    getWeakWordIds(progress, vocab)[0] ??
    getNewWordIds(progress, vocab)[0];
  const word =
    vocab.find((entry) => entry.id === id) ??
    vocab.find((entry) => progress.words[entry.id]) ??
    vocab[0];
  if (!word) return null;
  return { word, arabic: word.arabic.split(" / ")[0], isNew: !progress.words[word.id] };
}

/** Letters without vowel marks, so a short word can be shown larger than a phrase. */
export function arabicLength(arabic: string): number {
  return arabic.normalize("NFD").replace(/\p{M}/gu, "").length;
}
