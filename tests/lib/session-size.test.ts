import { expect, test } from "vitest";

import { SESSION_CARD_LIMIT, shortSession } from "../../src/lib/session-size";
import type { ExerciseDeck, UserProgress, VocabEntry } from "../../src/lib/types";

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
  expect(shortSession(deck, progress({}), { now })).toBe(deck);
});

test("due words come first, then unseen ones, then words not due yet", () => {
  const p = progress({
    w0: "2026-12-30T00:00:00.000Z",
    w1: "2026-12-24T00:00:00.000Z",
    w12: "2026-12-21T00:00:00.000Z",
    w13: "2026-12-01T00:00:00.000Z",
  });
  const deck = shortSession(deckOf(14), p, { now });
  expect(ids(deck)).toEqual(["w13", "w12", ...Array.from({ length: 10 }, (_, i) => `w${i + 2}`)]);
  expect(shortSession(deckOf(14), p, { now, waitingOnly: true }).questions).toHaveLength(12);
});

test("finishing one session makes the next one new cards", () => {
  const first = shortSession(deckOf(30), progress({}), { now });
  const later = Object.fromEntries(ids(first).map((id) => [id!, "2026-12-23T12:00:00.000Z"]));
  const second = shortSession(deckOf(30), progress(later), { now });
  expect(ids(second)).toEqual(Array.from({ length: 12 }, (_, i) => `w${i + 12}`));
});

const wordsOf = (n: number) =>
  Array.from({ length: n }, (_, i) => ({ id: `w${i}`, arabic: "ك", english: "x" })) as VocabEntry[];

test("a quiz shows each new word before asking, and both cards count toward the limit", () => {
  const { questions } = shortSession(deckOf(30), progress({}), { now, teach: wordsOf(30) });
  expect(questions).toHaveLength(SESSION_CARD_LIMIT);
  const met = new Set<string>();
  for (const q of questions) {
    if (q.intro) met.add(q.wordId!);
    else expect(met).toContain(q.wordId);
  }
  expect(met.size).toBe(6);
  expect(questions.slice(0, 3).every((q) => q.intro)).toBe(true);
});

test("words already started are asked without a card first", () => {
  const p = progress(Object.fromEntries(deckOf(20).questions.map((q) => [q.wordId!, "2026-12-21T00:00:00.000Z"])));
  const { questions } = shortSession(deckOf(20), p, { now, teach: wordsOf(20) });
  expect(questions).toHaveLength(12);
  expect(questions.some((q) => q.intro)).toBe(false);
});

test("the next session holds only words that are waiting, however few", () => {
  const p = progress(
    Object.fromEntries(deckOf(29).questions.map((q) => [q.wordId!, "2026-12-24T00:00:00.000Z"])),
  );
  const next = shortSession(deckOf(30), p, { now, teach: wordsOf(30), waitingOnly: true });
  expect(next.questions.map((q) => [q.wordId, Boolean(q.intro)])).toEqual([["w29", true], ["w29", false]]);
  const none = shortSession(deckOf(29), p, { now, waitingOnly: true });
  expect(none.questions).toHaveLength(0);
});
