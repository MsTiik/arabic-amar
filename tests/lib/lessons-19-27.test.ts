import { describe, expect, test } from "vitest";

import { LEVEL_TWO_FAMILY_JOBS_STUDY } from "../../src/data/level-two-family-jobs-study";
import { chartForms, LEVEL_TWO_GRAMMAR_SHEETS } from "../../src/data/level-two-grammar";
import { LEVEL_TWO_LESSON_13 } from "../../src/data/level-two-lesson-13";
import { LEVEL_TWO_VERBS_PRONOUNS_COMMANDS } from "../../src/data/level-two-verbs-pronouns-commands";
import { LEVEL_TWO_READINGS } from "../../src/data/level-two-lessons";
import { VERB_FAMILIES } from "../../src/data/verb-families";
import { coreVowelling } from "../../src/lib/audio-keys";
import { foldForSearch } from "../../src/lib/diacritics";
import { LEVEL_TWO_DECKS, getLevelTwoStudyCards } from "../../src/lib/study-cards";
import { lessonNoteItems } from "../../src/data/level-two-lesson-notes";
import { getSiteContent } from "../../src/lib/content";
import { createVocabSearch } from "../../src/lib/vocab-search";
import { getLevelTwoVocabularyEntries, getVocabularyBankContent } from "../../src/lib/vocabulary-bank";
import fixture from "../fixtures/quran-ayahs.json";

const entries = getLevelTwoVocabularyEntries();
const find = (query: string) => {
  const folded = foldForSearch(query);
  return entries.filter((entry) =>
    [entry.arabicFolded, ...(entry.arabicSearchForms ?? []), foldForSearch(entry.pronunciation ?? ""), foldForSearch(entry.english)].some(
      (value) => value.includes(folded),
    ),
  );
};

const NEW_READINGS = ["khalids-family", "what-do-you-want-to-be", "ahmad-at-school"];

// Lesson 19's plurals live in Lesson 13's section on the dual and the plural.
const PLURALS = LEVEL_TWO_LESSON_13.sections
  .filter((section) => section.id === "dual-and-plural")
  .map((section) => ({ ...section, blocks: section.blocks.filter((block) => block.kind === "table") }));

describe("Level 2 Lessons 19 to 27", () => {
  test("words are searchable by Arabic, transliteration and English", () => {
    for (const [arabic, transliteration, english] of [
      ["مُمَرِّض", "mumarriḍ", "nurse"],
      ["صَيَادِلَة", "ṣayādilah", "pharmacists"],
      ["مَحْكَمَة", "maḥkamah", "court"],
      ["كُلِّيَّة", "kulliyyah", "college"],
      ["قُضَاة", "quḍāh", "judges"],
      ["اِعْمَلْ", "iʿmal", "work!"],
      ["حُفَّاظ", "ḥuffāẓ", "memorisers"],
      ["أَحْضِرُوا", "aḥḍirū", "bring!"],
      ["أَنْتُمَا", "antumā", "you two"],
      ["مُحَاضَرَة", "muḥāḍarah", "lecture"],
    ]) {
      expect(find(arabic).length, arabic).toBeGreaterThan(0);
      expect(find(transliteration).length, transliteration).toBeGreaterThan(0);
      expect(find(english).length, english).toBeGreaterThan(0);
    }
  });

  // Runs the vocabulary page's own search over its own word list.
  test("every new word is found by Arabic (with and without vowels), transliteration and English, with its meaning", () => {
    const { vocab } = getVocabularyBankContent(getSiteContent());
    type Word = { arabic: string; transliteration: string; english: string };
    const strip = (value: string) => value.replace(/[[\]]/g, "");
    const words: Word[] = [
      ...[LEVEL_TWO_FAMILY_JOBS_STUDY, LEVEL_TWO_VERBS_PRONOUNS_COMMANDS, { ...LEVEL_TWO_LESSON_13, sections: PLURALS, sentenceWords: [] }].flatMap((notes) =>
        lessonNoteItems(notes).map(({ item }) => item),
      ),
      ...LEVEL_TWO_READINGS.filter((reading) => NEW_READINGS.includes(reading.slug)).flatMap((reading) =>
        [...reading.sentences, ...reading.questions.flatMap((q) => [q.question, q.answer])].flatMap((s) => [...s.tokens]),
      ),
      ...LEVEL_TWO_GRAMMAR_SHEETS.flatMap((sheet) => [
        ...sheet.feminineWithoutEnding,
        ...sheet.chartVerbs.flatMap((verb) => chartForms(verb, sheet.persons)),
      ]),
      ...VERB_FAMILIES.filter((family) => (family.levelTwoOrder ?? 0) >= 38).flatMap((family) => [
        ...Object.values(family.forms),
        ...(family.relatedForms ?? []),
        ...(family.opposite ? [family.opposite] : []),
      ]),
    ];
    const unique = new Map(words.map((word) => [`${word.arabic}|${word.transliteration}|${word.english}`, word]));
    expect(unique.size).toBeGreaterThan(1000);

    // Look up the cards for a word first, so each query only checks those.
    const key = (arabic: string, english: string) => `${coreVowelling(strip(arabic))}|${foldForSearch(english)}`;
    const cards = Map.groupBy(vocab, (entry) => key(entry.arabic, entry.english));
    const missing: string[] = [];
    for (const word of unique.values()) {
      const arabic = strip(word.arabic);
      const queries = {
        vowelled: arabic,
        unvowelled: arabic.normalize("NFC").replace(/[\u064B-\u0652\u0670]/g, ""),
        transliteration: word.transliteration,
        "plain transliteration": foldForSearch(word.transliteration),
        English: word.english,
      };
      for (const [how, query] of Object.entries(queries)) {
        const shown = (cards.get(key(arabic, word.english)) ?? []).some(createVocabSearch(vocab, query));
        if (!shown) missing.push(`${how}: ${query} (${arabic} = ${word.english})`);
      }
    }
    expect(missing).toEqual([]);
  }, 60_000);

  test("the three readings put every word in the vocabulary bank", () => {
    for (const slug of NEW_READINGS) {
      const reading = LEVEL_TWO_READINGS.find((candidate) => candidate.slug === slug)!;
      expect(reading, slug).toBeDefined();
      for (const token of reading.sentences.flatMap((sentence) => sentence.tokens)) {
        expect(find(token.arabic).length, `${slug}: ${token.arabic}`).toBeGreaterThan(0);
      }
    }
  });

  test("each lesson has a flashcard deck", () => {
    const cards = getLevelTwoStudyCards();
    const count = (slug: string) => cards.filter((card) => card.topicSlugs.includes(slug)).length;
    expect(count(LEVEL_TWO_DECKS.familyJobsStudy.slug)).toBeGreaterThan(80);
    expect(count(LEVEL_TWO_DECKS.verbsAndCommands.slug)).toBeGreaterThan(60);
    const nurse = cards.find((card) => card.arabic === "مُمَرِّض / مُمَرِّضُونَ");
    expect(nurse?.cardNotes).toContain("Woman: مُمَرِّضَة (nurse (f.))");
    const write = cards.find((card) => card.arabic === "كَتَبَ" && card.cardForms);
    expect(write?.cardNotes).toEqual(expect.arrayContaining(["To a woman: اُكْتُبِي", "To a group: اُكْتُبُوا"]));
  });

  test("moving a word to another page keeps its flashcard ID", () => {
    const ids = new Map(getLevelTwoStudyCards().map((card) => [card.id, card.arabic]));
    for (const [id, arabic] of [
      ["getting-to-know-each-other__sabburah", "سَبُّورَةٌ / سَبُّورَاتٌ"],
      ["family-jobs-and-study__umm", "أُمّ / أُمَّهَات"],
      ["family-jobs-and-study__takallama", "تَكَلَّمَ"],
      ["verbs-pronouns-and-commands__kursiyy", "كُرْسِيٌّ / كَرَاسِيُّ"],
      ["verbs-pronouns-and-commands__hamil-hawamil", "حَامِل / حَوَامِل"],
    ]) {
      expect(ids.get(`level-2-card__${id}`), id).toBe(arabic);
    }
  });

  test("the class verbs are in the verb families with the corrected forms", () => {
    const forms = (id: string) => {
      const family = VERB_FAMILIES.find((candidate) => candidate.id === id)!;
      return Object.values(family.forms).map((form) => form.arabic);
    };
    expect(forms("amila")).toEqual(["عَمِلَ", "يَعْمَلُ", "اِعْمَلْ", "عَمَل"]);
    expect(forms("hafiza")).toEqual(["حَفِظَ", "يَحْفَظُ", "اِحْفَظْ", "حِفْظ"]);
    expect(forms("aarada")).toEqual(["أَعْرَضَ", "يُعْرِضُ", "أَعْرِضْ", "إِعْرَاض"]);
    expect(forms("arada")[2]).toBe("أَرِدْ");
  });

  test("board mistakes are not copied onto the site", () => {
    const text = JSON.stringify([LEVEL_TWO_FAMILY_JOBS_STUDY, LEVEL_TWO_VERBS_PRONOUNS_COMMANDS]);
    for (const wrong of ["حَقِيبَات", "نَافِذَات", "مِسْطَرَات", "خَرِيطَات", "ثَلَاثُ سَنَوَاتٍ", "مِسَّاحَة"]) {
      expect(text, wrong).not.toContain(wrong);
    }
  });

  test("the Qur’an excerpt matches the fixture word for word", () => {
    expect(JSON.stringify(LEVEL_TWO_VERBS_PRONOUNS_COMMANDS).replace(/[[\]]/g, "")).toContain(
      fixture.ayahs["51:47"].split(" ").slice(0, 3).join(" "),
    );
  });
});
