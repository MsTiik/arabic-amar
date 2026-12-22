import { describe, expect, test } from "vitest";

import { getSiteContent } from "../../src/lib/content";
import { packBankWords, unpackBankWords, type PackedBankWord } from "../../src/lib/vocab-bank-data";
import { createVocabSearch, rankVocabMatches } from "../../src/lib/vocab-search";
import { getLevelTwoVocabularyEntries, getVocabularyBankContent } from "../../src/lib/vocabulary-bank";

const { vocab } = getVocabularyBankContent(getSiteContent());
const sent = JSON.parse(JSON.stringify(packBankWords(vocab))) as PackedBankWord[];
const received = unpackBankWords(sent);

describe("vocabulary page download", () => {
  test("every bank entry arrives with everything search and the cards use", () => {
    expect(received).toHaveLength(vocab.length);
    for (const [index, entry] of vocab.entries()) {
      expect(received[index]).toMatchObject(
        JSON.parse(
          JSON.stringify({
            id: entry.id,
            arabic: entry.arabic,
            arabicFolded: entry.arabicFolded,
            arabicSearchForms: entry.arabicSearchForms,
            pronunciation: entry.pronunciation,
            english: entry.english,
            category: entry.category,
            subCategory: entry.subCategory,
            gender: entry.gender,
            isExtra: entry.isExtra,
            nationalityArabic: entry.nationalityArabic,
            topicSlugs: entry.topicSlugs,
          }),
        ),
      );
    }
  });

  test("searches give the same results as on the full bank", () => {
    for (const query of ["هذا", "بيت", "hadha", "rasun", "house", "teacher"]) {
      const ids = (entries: typeof vocab) => entries.filter(createVocabSearch(entries, query)).map((entry) => entry.id);
      expect(ids(received), query).toEqual(ids(vocab));
      expect(ids(received).length, query).toBeGreaterThan(0);
    }
  });

  test("Level 2 entries are findable by Arabic, transliteration and English", () => {
    const levelTwo = getLevelTwoVocabularyEntries();
    for (const entry of levelTwo.filter((_, index) => index % 97 === 0)) {
      for (const query of [entry.arabic, entry.pronunciation ?? "", entry.english]) {
        expect(received.some(createVocabSearch(received, query)), `${entry.id}: ${query}`).toBe(true);
      }
    }
  });
});

describe("search order", () => {
  const search = (query: string) => rankVocabMatches(received.filter(createVocabSearch(received, query)), query);

  test("the word itself comes before entries that only match a lesson's name", () => {
    const results = search("house");
    expect(results[0].english.toLowerCase().split(/\s*[/,;]\s*/)).toContain("house");
    const lastWithWord = results.findLastIndex((entry) => /house/i.test(entry.english));
    const firstWithout = results.findIndex((entry) => !/house/i.test(`${entry.english} ${entry.pronunciation}`));
    expect(firstWithout).toBeGreaterThan(lastWithWord);
  });

  test("ordering never drops a result", () => {
    for (const query of ["house", "هذا", "ra"]) {
      expect(search(query)).toHaveLength(received.filter(createVocabSearch(received, query)).length);
    }
  });
});
