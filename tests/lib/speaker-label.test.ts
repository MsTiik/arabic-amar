import { describe, expect, test } from "vitest";
import { getSiteContent } from "../../src/lib/content";
import {
  makeConnectingLettersDeck,
  makeFlashcardDeck,
  makeGenderQuizDeck,
  makeMultipleChoiceDeck,
  makeWhichLetterDeck,
  speakerLabelFor,
} from "../../src/lib/exercises";
import { getLevelTwoStudyCards } from "../../src/lib/study-cards";
import type { ExerciseQuestion } from "../../src/lib/types";

// P0-8: the quiz speaker buttons used to be labelled with question.prompt, so
// screen readers announced "Play pronunciation of What does this word mean?".
const vocab = getSiteContent().vocab;
const levelTwo = getLevelTwoStudyCards();
const opts = { id: "t", title: "t" };

function questionsWithAudio(): ExerciseQuestion[] {
  const decks = [
    makeFlashcardDeck(vocab, opts),
    makeFlashcardDeck(levelTwo, opts),
    makeMultipleChoiceDeck(vocab, vocab, "ar-to-en", opts),
    makeMultipleChoiceDeck(levelTwo, levelTwo, "ar-to-en", opts),
    makeMultipleChoiceDeck(vocab, vocab, "en-to-ar", opts),
    makeMultipleChoiceDeck(vocab, vocab, "translit-to-ar", opts),
    makeGenderQuizDeck(vocab, opts),
    makeConnectingLettersDeck(vocab, opts),
    makeWhichLetterDeck(opts),
  ];
  return decks.flatMap((d) => d.questions).filter((q) => q.promptArabic);
}

describe("speaker button labels (P0-8)", () => {
  const questions = questionsWithAudio();

  test("covers every deck kind that shows a speaker", () => {
    const kinds = new Set(questions.map((q) => q.kind));
    expect(questions.length).toBeGreaterThan(100);
    expect(kinds.size).toBeGreaterThanOrEqual(5);
  });

  test("never names the question prompt and is never empty", () => {
    for (const q of questions) {
      const label = speakerLabelFor(q);
      expect(label.trim(), q.id).not.toBe("");
      expect(label, q.id).not.toBe(q.prompt);
    }
  });

  test("names the word's transliteration on an Arabic-to-English question", () => {
    const q = makeMultipleChoiceDeck(vocab, vocab, "ar-to-en", opts).questions.find(
      (x) => x.promptArabic && x.promptHint,
    )!;
    expect(q.prompt).toBe("What does this word mean?");
    expect(speakerLabelFor(q)).toBe(q.promptHint);
  });

  test("names only the form that plays on a multi-form verb card", () => {
    const q = makeFlashcardDeck(levelTwo, opts).questions.find((x) => x.promptArabic?.includes(" · "))!;
    expect(q).toBeDefined();
    const label = speakerLabelFor(q);
    expect(label).not.toContain(" · ");
    expect(q.promptHint?.split(" · ")).toContain(label);
  });

  test("does not leak the English answer on connecting-letters questions", () => {
    const qs = makeConnectingLettersDeck(vocab, opts).questions;
    expect(qs.length).toBeGreaterThan(0);
    for (const q of qs) expect(speakerLabelFor(q)).not.toBe(q.promptHint);
  });
});
