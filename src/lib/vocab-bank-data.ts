import { foldForSearch } from "@/lib/diacritics";
import type { VocabEntry } from "@/lib/types";

export const VOCAB_BANK_DATA_URL = "/vocabulary/words.json";

/** A bank entry as sent to the browser, without what it can work out or doesn't show. */
export type PackedBankWord = Omit<
  VocabEntry,
  "arabicFolded" | "isExtra" | "lessonId" | "cardForms" | "cardNotes" | "numericValue" | "weekdayIndex" | "monthIndex" | "monthSystem"
> & {
  isExtra?: true;
  /** Only when it isn't simply `arabic` folded. */
  arabicFolded?: string;
};

export function packBankWords(vocab: readonly VocabEntry[]): PackedBankWord[] {
  return vocab.map((entry) => ({
    id: entry.id,
    arabic: entry.arabic,
    arabicFolded: entry.arabicFolded === foldForSearch(entry.arabic) ? undefined : entry.arabicFolded,
    arabicSearchForms: entry.arabicSearchForms,
    pronunciation: entry.pronunciation,
    english: entry.english,
    category: entry.category,
    subCategory: entry.subCategory,
    gender: entry.gender,
    isExtra: entry.isExtra || undefined,
    continent: entry.continent,
    country: entry.country,
    nationalityArabic: entry.nationalityArabic,
    nationalityPronunciation: entry.nationalityPronunciation,
    topicSlugs: entry.topicSlugs,
  }));
}

export function unpackBankWords(words: readonly PackedBankWord[]): VocabEntry[] {
  return words.map((word) => ({
    ...word,
    arabicFolded: word.arabicFolded ?? foldForSearch(word.arabic),
    isExtra: word.isExtra ?? false,
    lessonId: word.topicSlugs[0] ?? "",
  }));
}

let loading: Promise<VocabEntry[]> | null = null;

/** The bank's words, downloaded once per visit. A failed download can be retried. */
export function loadBankWords(): Promise<VocabEntry[]> {
  loading ??= fetch(VOCAB_BANK_DATA_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`Vocabulary download failed: ${response.status}`);
      return response.json() as Promise<PackedBankWord[]>;
    })
    .then(unpackBankWords)
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}
