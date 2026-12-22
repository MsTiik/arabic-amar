import { describe, expect, test } from "vitest";

import { countReadyTomorrow, nextStepLabel, planNextStep } from "../../src/lib/next-step";
import type { UserProgress } from "../../src/lib/types";

const ids = (n: number) => Array.from({ length: n }, (_, i) => `w${i}`);

describe("planNextStep", () => {
  test("missed words come before new ones, without repeats", () => {
    expect(planNextStep(["a", "b", "a"], ids(20))).toEqual({ kind: "missed", wordIds: ["a", "b"] });
  });

  test("offers at most 10 new words after a clean session", () => {
    expect(planNextStep([], ids(30))?.wordIds).toHaveLength(10);
  });

  test("offers nothing when there is nothing left", () => {
    expect(planNextStep([], [])).toBeNull();
  });

  test("labels match the count", () => {
    expect(nextStepLabel({ kind: "missed", wordIds: ["a"] })).toBe("Review the word you missed");
    expect(nextStepLabel({ kind: "missed", wordIds: ["a", "b"] })).toBe("Review the 2 you missed");
    expect(nextStepLabel({ kind: "new", wordIds: ids(10) })).toBe("Learn 10 new words");
    expect(nextStepLabel({ kind: "new", wordIds: ["a"] })).toBe("Learn 1 new word");
  });
});

test("countReadyTomorrow counts started words due by the end of tomorrow", () => {
  const now = new Date(2026, 11, 22, 23, 30);
  const word = (nextDue: Date) => ({
    attempts: 1,
    correct: 1,
    streak: 1,
    mastery: 1 as const,
    lastSeen: now.toISOString(),
    nextDue: nextDue.toISOString(),
  });
  const progress: UserProgress = {
    version: 1,
    startedAt: now.toISOString(),
    streak: { count: 1, lastDay: "2026-12-22" },
    daily: { goalCards: 20, today: { date: "2026-12-22", cardsSeen: 3, correct: 3 } },
    words: {
      overdue: word(new Date(2026, 11, 22, 9)),
      tomorrow: word(new Date(2026, 11, 23, 23, 30)),
      later: word(new Date(2026, 11, 24, 0, 1)),
    },
    topics: {},
  };
  expect(countReadyTomorrow(progress, ["overdue", "tomorrow", "later", "never-seen"], now)).toBe(2);
});
