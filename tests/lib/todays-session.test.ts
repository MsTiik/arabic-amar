import { describe, expect, test } from "vitest";

import { getSiteContent } from "../../src/lib/content";
import { makeMultipleChoiceDeck } from "../../src/lib/exercises";
import { SESSION_CARD_LIMIT } from "../../src/lib/session-size";
import { getStudyContent } from "../../src/lib/study-cards";
import { teachFirst } from "../../src/lib/teach-first";
import { pickTodaysWords } from "../../src/lib/todays-session";
import type { UserProgress } from "../../src/lib/types";

const { vocab } = getStudyContent(getSiteContent());
const ids = vocab.map((word) => word.id);
const practised = (wordIds: string[]) =>
  ({ words: Object.fromEntries(wordIds.map((id) => [id, {}])) }) as unknown as UserProgress;

/** The cards a learner would see, in order. */
function session(progress: UserProgress, lists: { dueIds?: string[]; mistakeIds?: string[]; newIds?: string[] }) {
  const words = pickTodaysWords({ vocab, progress, dueIds: [], mistakeIds: [], newIds: [], extra: vocab, ...lists });
  const deck = makeMultipleChoiceDeck(words, vocab, "ar-to-en", { id: "d", title: "D" });
  return teachFirst(deck.questions, vocab, progress);
}

describe("today's session", () => {
  test.each([
    ["a newcomer", practised([]), { newIds: ids }],
    ["reviews plus new words", practised(ids.slice(0, 5)), { dueIds: ids.slice(0, 5), newIds: ids.slice(5) }],
    ["one card left over", practised(ids.slice(0, 11)), { dueIds: ids.slice(0, 7), mistakeIds: ids.slice(7, 11), newIds: ids.slice(11) }],
    ["nothing due or new", practised(ids.slice(0, 40)), {}],
  ])("%s: every new word is shown before it is asked, in one short session", (_name, progress, lists) => {
    const cards = session(progress, lists);
    // One short is fine: a new word needs two cards, so it can't fill a single gap.
    expect(cards.length).toBeLessThanOrEqual(SESSION_CARD_LIMIT);
    expect(cards.length).toBeGreaterThanOrEqual(SESSION_CARD_LIMIT - 1);
    const met = new Set(Object.keys(progress.words));
    for (const card of cards) {
      if (card.intro) met.add(card.wordId!);
      else expect(met).toContain(card.wordId);
    }
  });

  test("due reviews come before new words when there are plenty of both", () => {
    const words = pickTodaysWords({
      vocab, progress: practised(ids.slice(0, 20)), dueIds: ids.slice(0, 20), mistakeIds: [], newIds: ids.slice(20),
    });
    expect(words.map((word) => word.id)).toEqual([...ids.slice(0, 8), ...ids.slice(20, 22)]);
  });
});
