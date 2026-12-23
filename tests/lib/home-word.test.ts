import { describe, expect, test } from "vitest";

import { getSiteContent } from "../../src/lib/content";
import { arabicLength, pickHomeWord } from "../../src/lib/home-word";
import { buildDailyPathPlan, getNewWordIds } from "../../src/lib/progress";
import { getStudyContent } from "../../src/lib/study-cards";
import type { UserProgress, WordProgress } from "../../src/lib/types";

const { vocab, topics } = getStudyContent(getSiteContent());
const core = vocab.filter((word) => !word.isExtra);

function progressWith(words: Record<string, Partial<WordProgress>>): UserProgress {
  const full = Object.fromEntries(
    Object.entries(words).map(([id, word]) => [
      id,
      { attempts: 3, correct: 3, streak: 3, mastery: 3, lastSeen: "2026-01-01T00:00:00.000Z", nextDue: "2999-01-01T00:00:00.000Z", ...word },
    ]),
  );
  return {
    version: 1,
    startedAt: "2026-01-01T00:00:00.000Z",
    streak: { count: 0, lastDay: "", freezesAvailable: 2, lastFreezeRegenAt: "2026-01-01" },
    daily: { goalCards: 20, today: { date: "2026-01-01", cardsSeen: 0, correct: 0 } },
    words: full as UserProgress["words"],
    topics: {},
  };
}

describe("the word on the homepage", () => {
  test("a newcomer sees a word from their first session, with its meaning", () => {
    const progress = progressWith({});
    const picked = pickHomeWord(progress, vocab)!;
    expect(picked.isNew).toBe(true);
    expect(getNewWordIds(progress, vocab).slice(0, 10)).toContain(picked.word.id);
  });

  test("a due word comes before a new one, matching the main button", () => {
    const progress = progressWith({ [core[5].id]: { nextDue: "2026-01-02T00:00:00.000Z" } });
    expect(pickHomeWord(progress, vocab)).toMatchObject({ word: { id: core[5].id }, isNew: false });
    expect(buildDailyPathPlan(progress, vocab, topics).steps.find((s) => s.status === "ready")?.id).toBe("due");
  });

  test("with nothing left to learn or review it still shows a word", () => {
    const progress = progressWith(Object.fromEntries(vocab.map((word) => [word.id, {}])));
    expect(pickHomeWord(progress, vocab)?.isNew).toBe(false);
  });

  test("no vocabulary, no word", () => {
    expect(pickHomeWord(progressWith({}), [])).toBeNull();
  });

  test("vowel marks don't count towards a word's length", () => {
    expect(arabicLength("وَجْهٌ")).toBe(3);
  });
});
