import { describe, expect, test } from "vitest";

import { getSiteContent } from "../../src/lib/content";
import { makeFillBlankDeck, makeGenderQuizDeck, makeMultipleChoiceDeck } from "../../src/lib/exercises";
import { shortSession } from "../../src/lib/session-size";
import { getStudyContent } from "../../src/lib/study-cards";
import { teachFirst } from "../../src/lib/teach-first";
import type { UserProgress } from "../../src/lib/types";

const { vocab, topics } = getStudyContent(getSiteContent());
const fresh = { words: {} } as unknown as UserProgress;
const opts = { id: "d", title: "D" };

describe.each(topics.map((topic) => [topic.slug, topic] as const))("%s quizzes", (slug, topic) => {
  const words = topic.wordIds
    ? vocab.filter((v) => topic.wordIds!.includes(v.id))
    : vocab.filter((v) => v.topicSlugs.includes(slug));

  test.each([
    ["choice", makeMultipleChoiceDeck(words, vocab, "ar-to-en", opts)],
    ["typing", makeFillBlankDeck(words, opts)],
    ["gender", makeGenderQuizDeck(words, opts)],
  ] as const)("%s: a newcomer meets every word before being asked", (_kind, deck) => {
    const all = teachFirst(deck.questions, vocab, fresh);
    expect(all.filter((q) => !q.intro).map((q) => q.id).sort()).toEqual(deck.questions.map((q) => q.id).sort());
    expect(new Set(all.map((q) => q.id)).size).toBe(all.length);
    const met = new Set<string>();
    for (const question of all) {
      if (question.intro) met.add(question.wordId!);
      else expect(met).toContain(question.wordId);
    }
    expect(shortSession(deck, fresh, { teach: vocab }).questions.length).toBeLessThanOrEqual(12);
  });
});

test("a verb's card shows every form the quiz can ask about", () => {
  const verb = vocab.find((v) => (v.cardForms?.length ?? 0) > 1)!;
  const [intro] = teachFirst(makeMultipleChoiceDeck([verb], vocab, "ar-to-en", opts).questions, vocab, fresh);
  expect(intro.answerForms).toEqual(verb.cardForms);
});

test("before a gender question the card says which gender it is", () => {
  const word = vocab.find((v) => v.gender === "F")!;
  const [intro] = teachFirst(makeGenderQuizDeck([word], opts).questions, vocab, fresh);
  expect(intro.answerDetail).toContain("Feminine");
});
