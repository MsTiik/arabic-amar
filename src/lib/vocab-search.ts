import { foldForSearch, foldedSearchMatches, isArabicFolded } from "@/lib/diacritics";
import type { VocabEntry } from "@/lib/types";

// Folding every entry on every keystroke is slow, so each entry is folded once.
const foldedEntries = new WeakMap<VocabEntry, { arabic: string[]; all: string[] }>();

function foldEntry(v: VocabEntry) {
  let folded = foldedEntries.get(v);
  if (!folded) {
    const arabic = [v.arabicFolded, ...(v.arabicSearchForms ?? []), foldForSearch(v.arabic)];
    folded = {
      arabic,
      all: [
        ...arabic,
        ...[v.pronunciation, v.english, v.category, v.subCategory, v.continent, v.country].map((value) =>
          foldForSearch(value ?? ""),
        ),
      ],
    };
    foldedEntries.set(v, folded);
  }
  return folded;
}

/**
 * The vocabulary bank's search. Arabic matches whole words, and falls back to
 * the start of a word only when nothing in the bank matches exactly.
 */
export function createVocabSearch(vocab: readonly VocabEntry[], query: string): (entry: VocabEntry) => boolean {
  const folded = foldForSearch(query);
  if (!folded) return () => true;
  const allowArabicPrefix =
    isArabicFolded(folded) &&
    !vocab.some((v) => foldEntry(v).arabic.some((value) => foldedSearchMatches(value, folded, { exactArabic: true })));
  return (v) =>
    foldEntry(v).all.some((value) => foldedSearchMatches(value, folded, { exactArabic: true, allowArabicPrefix }));
}
