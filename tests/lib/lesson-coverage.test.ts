import { describe, expect, test } from "vitest";

import { getSiteContent } from "../../src/lib/content";
import { foldForSearch } from "../../src/lib/diacritics";
import { deriveVerbCardsForEmptyLessons } from "../../src/lib/post-process";
import { getLevelTwoStudyCards, getStudyContent } from "../../src/lib/study-cards";
import type { SiteContent } from "../../src/lib/types";

describe("every lesson has words to practise", () => {
  test("no lesson has zero vocabulary", () => {
    const empty = getSiteContent().lessons.filter((lesson) => lesson.vocabIds.length === 0);
    expect(empty.map((lesson) => `${lesson.number} ${lesson.title}`)).toEqual([]);
  });

  test("Verbs in the Classroom has one four-form card per verb", () => {
    const content = getSiteContent();
    const lesson = content.lessons.find((l) => l.id === "lesson-verbs-in-the-classroom")!;
    const cards = content.vocab.filter((v) => lesson.vocabIds.includes(v.id));
    expect(cards.length).toBeGreaterThanOrEqual(15);
    for (const card of cards) {
      expect(card.cardForms?.map((f) => f.label)).toEqual(
        expect.arrayContaining(["Past", "Present", "Command", "Verbal noun"]),
      );
    }
  });
});

describe("Level 1 and Level 2 share one card per verb", () => {
  test("no verb appears twice in the practice pool", () => {
    const { vocab } = getStudyContent(getSiteContent());
    const ids = vocab.map((v) => v.id);
    expect(new Set(ids).size).toBe(ids.length);
    const presents = vocab
      .flatMap((v) => v.cardForms?.filter((f) => f.label === "Present").map((f) => foldForSearch(f.arabic)) ?? []);
    const dupes = presents.filter((p, i) => presents.indexOf(p) !== i);
    expect(dupes).toEqual([]);
  });

  test("a Lesson 10 verb Level 2 already teaches keeps the Level 2 card ID (progress carries over)", () => {
    const kataba = getSiteContent().vocab.find(
      (v) => v.lessonId === "lesson-verbs-in-the-classroom" && v.pronunciation === "kataba",
    );
    expect(kataba?.id).toBe(getLevelTwoStudyCards().find((c) => c.pronunciation === "kataba" && c.cardForms)?.id);
  });

  test("lessons that already have words are left alone", () => {
    const content: SiteContent = {
      ...getSiteContent(),
      lessons: getSiteContent().lessons.map((l) => ({ ...l, vocabIds: l.vocabIds.length ? l.vocabIds : ["x"] })),
    };
    expect(deriveVerbCardsForEmptyLessons(content)).toBe(content);
  });
});
