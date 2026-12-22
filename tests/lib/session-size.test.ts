import { expect, test } from "vitest";

import { countWaiting, SESSION_CARD_LIMIT, shortSession } from "../../src/lib/session-size";
import type { ExerciseDeck, UserProgress } from "../../src/lib/types";

const now = new Date("2026-12-22T12:00:00.000Z");
const deckOf = (n: number): ExerciseDeck => ({
  id: "d",
  title: "D",
  questions: Array.from({ length: n }, (_, i) => ({
    id: `q${i}`,
    kind: "flashcard",
    wordId: `w${i}`,
    prompt: "x",
  })),
});
const progress = (due: Record<string, string>) =>
  ({
    words: Object.fromEntries(Object.entries(due).map(([id, nextDue]) => [id, { nextDue }])),
  }) as unknown as UserProgress;
const ids = (deck: ExerciseDeck) => deck.questions.map((q) => q.wordId);

test("a short deck is left as it is", () => {
  const deck = deckOf(SESSION_CARD_LIMIT);
  expect(shortSession(deck, progress({}), now)).toBe(deck);
});

test("due words come first, then unseen ones, then words not due yet", () => {
  const p = progress({
    w0: "2026-12-30T00:00:00.000Z",
    w1: "2026-12-24T00:00:00.000Z",
    w12: "2026-12-21T00:00:00.000Z",
    w13: "2026-12-01T00:00:00.000Z",
  });
  const deck = shortSession(deckOf(14), p, now);
  expect(ids(deck)).toEqual(["w13", "w12", ...Array.from({ length: 10 }, (_, i) => `w${i + 2}`)]);
  expect(countWaiting(deckOf(14), p, now)).toBe(12);
});

test("finishing one session makes the next one new cards", () => {
  const first = shortSession(deckOf(30), progress({}), now);
  const later = Object.fromEntries(ids(first).map((id) => [id!, "2026-12-23T12:00:00.000Z"]));
  const second = shortSession(deckOf(30), progress(later), now);
  expect(ids(second)).toEqual(Array.from({ length: 12 }, (_, i) => `w${i + 12}`));
});
