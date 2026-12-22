import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";

import { LESSON_PACKS } from "../../src/data/lesson-packs";
import { getSiteContent } from "../../src/lib/content";
import {
  buildLessonPackDeck,
  lessonPackPreviewImage,
  lessonPackShareUrl,
  lessonPackWords,
  nextLessonPack,
} from "../../src/lib/lesson-packs";
import { getStudyContent } from "../../src/lib/study-cards";
import type { UserProgress } from "../../src/lib/types";

const { vocab } = getStudyContent(getSiteContent());

function progressWith(ids: readonly string[]): UserProgress {
  const at = "2026-12-22T10:00:00.000Z";
  return {
    words: Object.fromEntries(
      ids.map((id) => [
        id,
        { attempts: 1, correct: 1, streak: 1, mastery: 1, lastSeen: at, nextDue: at },
      ]),
    ),
  } as unknown as UserProgress;
}

test("pack addresses are unique and link-safe", () => {
  const slugs = LESSON_PACKS.map((pack) => pack.slug);
  expect(new Set(slugs).size).toBe(slugs.length);
  for (const slug of slugs) expect(slug).toMatch(/^[a-z0-9]+(-[a-z0-9]+)*$/);
});

describe.each(LESSON_PACKS.map((pack) => [pack.slug, pack] as const))("pack %s", (_slug, pack) => {
  const words = lessonPackWords(pack, vocab);

  test("has 8 to 12 different cards that all exist", () => {
    expect(new Set(pack.wordIds).size).toBe(pack.wordIds.length);
    expect(words.map((word) => word.id)).toEqual([...pack.wordIds]);
    expect(words.length).toBeGreaterThanOrEqual(8);
    expect(words.length).toBeLessThanOrEqual(12);
  });

  test("no two words share a meaning, so every question has one right answer", () => {
    const meanings = words.flatMap((word) => [
      ...new Set(word.english.split(/[/,]/).map((part) => part.trim().toLowerCase())),
    ]);
    expect(new Set(meanings).size).toBe(meanings.length);
  });

  test("shows every new word before asking about it, and asks each once", () => {
    const { questions } = buildLessonPackDeck(pack, words, progressWith([]));
    const met = new Set<string>();
    const asked: string[] = [];
    for (const question of questions) {
      if (question.intro) {
        met.add(question.wordId!);
        expect(question.answerDetail).toMatch(/^Say it: \S/);
      }
      else {
        expect(met).toContain(question.wordId);
        expect(question.options).toHaveLength(4);
        expect(question.options?.some((o) => o.id === question.correctAnswerId)).toBe(true);
        asked.push(question.wordId!);
      }
    }
    expect(asked.sort()).toEqual([...pack.wordIds].sort());
  });

  test("words already started are asked without being introduced again", () => {
    const { questions } = buildLessonPackDeck(pack, words, progressWith(pack.wordIds.slice(0, 2)));
    expect(questions.filter((q) => q.intro)).toHaveLength(words.length - 2);
    expect(questions.filter((q) => !q.intro)).toHaveLength(words.length);
  });

  test("has a link preview picture and a tagged share link", () => {
    expect(existsSync(join(process.cwd(), "public", lessonPackPreviewImage(pack)))).toBe(true);
    const url = new URL(lessonPackShareUrl(pack));
    expect(url.pathname).toBe(`/start/${pack.slug}`);
    expect(url.searchParams.get("utm_campaign")).toBe(pack.slug);
  });
});

test("the next pack skips ones the learner has already started in full", () => {
  const [first, second, third] = LESSON_PACKS;
  expect(nextLessonPack(first.slug, progressWith([]))).toBe(second);
  expect(nextLessonPack(first.slug, progressWith(second.wordIds))).toBe(third);
  expect(nextLessonPack(LESSON_PACKS.at(-1)!.slug, progressWith([]))).toBeUndefined();
});
