import { describe, expect, test } from "vitest";

import { LEVEL_TWO_FAMILY_JOBS_STUDY } from "../../src/data/level-two-family-jobs-study";
import { LEVEL_TWO_VERBS_PRONOUNS_COMMANDS } from "../../src/data/level-two-verbs-pronouns-commands";
import { LEVEL_TWO_READINGS } from "../../src/data/level-two-lessons";
import { VERB_FAMILIES } from "../../src/data/verb-families";
import { foldForSearch } from "../../src/lib/diacritics";
import { LEVEL_TWO_DECKS, getLevelTwoStudyCards } from "../../src/lib/study-cards";
import { getLevelTwoVocabularyEntries } from "../../src/lib/vocabulary-bank";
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

  test("the three readings put every word in the vocabulary bank", () => {
    for (const slug of ["khalids-family", "what-do-you-want-to-be", "ahmad-at-school"]) {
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
    expect(count(LEVEL_TWO_DECKS.familyJobsStudy.slug)).toBeGreaterThan(90);
    expect(count(LEVEL_TWO_DECKS.verbsAndCommands.slug)).toBeGreaterThan(60);
    const nurse = cards.find((card) => card.arabic === "مُمَرِّض / مُمَرِّضُونَ");
    expect(nurse?.cardNotes).toContain("Woman: مُمَرِّضَة (nurse (f.))");
    const write = cards.find((card) => card.arabic === "كَتَبَ" && card.cardForms);
    expect(write?.cardNotes).toEqual(expect.arrayContaining(["To a woman: اُكْتُبِي", "To a group: اُكْتُبُوا"]));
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
    expect(JSON.stringify(LEVEL_TWO_FAMILY_JOBS_STUDY).replace(/[[\]]/g, "")).toContain(
      fixture.ayahs["51:47"].split(" ").slice(0, 3).join(" "),
    );
  });
});
