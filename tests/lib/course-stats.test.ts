import { describe, expect, test } from "vitest";

import { getSiteContent } from "../../src/lib/content";
import { getCourseProgress } from "../../src/lib/course-progress";
import { getCourseStats } from "../../src/lib/course-stats";
import { getStudyContent } from "../../src/lib/study-cards";
import type { UserProgress } from "../../src/lib/types";

const content = getSiteContent();
const stats = getCourseStats(content);

describe("getCourseStats", () => {
  test("the two levels add up to the total, with no word counted twice", () => {
    const ids = [...stats.wordIdsByLevel["level-1"], ...stats.wordIdsByLevel["level-2"]];
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.length).toBe(stats.words);
    expect(stats.wordIdsByLevel["level-2"].length).toBeGreaterThan(0);
  });

  test("matches the total on the homepage's progress card", () => {
    const { vocab, topics } = getStudyContent(content);
    const progress = { words: {}, topics: {} } as unknown as UserProgress;
    expect(getCourseProgress(progress, vocab, topics).totalWords).toBe(stats.words);
  });

  test("the Level 1 lesson count is the number of lessons in the content", () => {
    expect(stats.levelOneLessons).toBe(content.lessons.length);
    expect(stats.levelTwoTopics).toBeGreaterThan(0);
  });
});
