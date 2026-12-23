import { describe, expect, test } from "vitest";

import { NAMES_OF_ALLAH } from "../../src/data/names-of-allah";
import {
  buildNamesOfAllahSessionDeck,
  getActiveSetIndex,
  getDueNameIds,
  getNamesPlan,
  getNameState,
  isSetReady,
  isTrickyName,
  NAMES_OF_ALLAH_SET_COUNT,
  unitsIntroducedToday,
  getNamesNudge,
  namesPrimaryAction,
  namesSecondaryAction,
  namesPlanSummary,
  NAMES_PACE_CHOICES,
  NAMES_PACE_STORAGE_KEY,
  parseNamesSessionMode,
  isStaleNamesPracticeUrl,
  readNamesPace,
  writeNamesPace,
  markNamesNudgeShown,
  getNameSetProgress,
  getNamesOfAllahSets,
  getNameUnits,
  getSetUnits,
  NAME_PAIRS,
  hasStartedNames,
  nameOfAllahSourceLabel,
  nameOfAllahWordId,
  NAMES_OF_ALLAH_TOPIC_SLUG,
  NAMES_OF_ALLAH_VOCAB,
  NAMES_OF_ALLAH_WORD_IDS,
  setIndexForNameId,
  shouldShowNamesNudge,
  summarizeNamesOfAllahProgress,
} from "../../src/lib/names-of-allah";
import { learningRepsOf, localDateIso } from "../../src/lib/progress";
import type { ExerciseQuestion, Mastery, UserProgress } from "../../src/lib/types";

function emptyProgress(): UserProgress {
  return {
    version: 1,
    startedAt: "2026-01-01T00:00:00.000Z",
    streak: {
      count: 0,
      lastDay: "",
      freezesAvailable: 2,
      lastFreezeRegenAt: "2026-01-01",
    },
    daily: {
      goalCards: 20,
      today: { date: "2026-01-01", cardsSeen: 0, correct: 0 },
    },
    words: {},
    topics: {},
  };
}

describe("Names of Allah data", () => {
  test("includes 99 entries with required study fields and sources", () => {
    expect(NAMES_OF_ALLAH).toHaveLength(99);
    expect(new Set(NAMES_OF_ALLAH.map((name) => name.id)).size).toBe(99);

    for (const name of NAMES_OF_ALLAH) {
      expect(name.arabic.trim()).not.toBe("");
      expect(name.transliteration.trim()).not.toBe("");
      expect(name.shortMeaning.trim()).not.toBe("");
      expect(name.explanation.trim().length).toBeGreaterThan(24);
      expect(name.sources.length).toBeGreaterThan(0);
      expect(name.sources.some((source) => source.type === "hadith")).toBe(
        true,
      );

      for (const source of name.sources) {
        if (source.type === "quran") {
          expect(source.reference).toMatch(/^Qur'an \d+:\d+$/);
          expect(source.url).toMatch(/^https:\/\/quran\.com\/\d+\/\d+$/);
        } else {
          expect(source.reference).toBe(
            "Jami' at-Tirmidhi 3507 enumeration (da'if grade)",
          );
          expect(source.url).toBe("https://sunnah.com/tirmidhi:3507");
        }
      }
    }
  });

  test("maps names into stable progress-tracked vocabulary ids", () => {
    expect(NAMES_OF_ALLAH_VOCAB).toHaveLength(NAMES_OF_ALLAH.length);
    expect(NAMES_OF_ALLAH_WORD_IDS).toHaveLength(NAMES_OF_ALLAH.length);

    for (const [index, name] of NAMES_OF_ALLAH.entries()) {
      const vocab = NAMES_OF_ALLAH_VOCAB[index];
      expect(vocab).toMatchObject({
        id: nameOfAllahWordId(name),
        arabic: name.arabic,
        pronunciation: name.transliteration,
        english: name.shortMeaning,
        category: "Names of Allah",
        topicSlugs: [NAMES_OF_ALLAH_TOPIC_SLUG],
        lessonId: "names-of-allah",
      });
      expect(vocab.arabicFolded.trim()).not.toBe("");
    }
  });
});

describe("Names of Allah progress summary", () => {
  test("uses the set rows' states: legacy familiar/mastered names count as learned", () => {
    const progress = emptyProgress();
    progress.words[NAMES_OF_ALLAH_WORD_IDS[0]] = {
      attempts: 3,
      correct: 3,
      streak: 3,
      mastery: 2,
      lastSeen: "2026-01-01T00:00:00.000Z",
      nextDue: "2026-01-04T00:00:00.000Z",
    };
    progress.words[NAMES_OF_ALLAH_WORD_IDS[1]] = {
      attempts: 5,
      correct: 5,
      streak: 5,
      mastery: 3,
      lastSeen: "2026-01-01T00:00:00.000Z",
      nextDue: "2026-01-08T00:00:00.000Z",
    };
    progress.words[NAMES_OF_ALLAH_WORD_IDS[2]] = {
      attempts: 1,
      correct: 1,
      streak: 1,
      mastery: 1,
      lastSeen: "2026-01-01T00:00:00.000Z",
      nextDue: "2026-01-02T00:00:00.000Z",
    };

    // A name answered right once but missed 3 times is learning and tricky.
    progress.words[NAMES_OF_ALLAH_WORD_IDS[3]] = {
      attempts: 4,
      correct: 1,
      streak: 0,
      mastery: 0,
      lastSeen: "2026-01-01T00:00:00.000Z",
      nextDue: "2026-01-02T00:00:00.000Z",
      intervalDays: 1,
      learningReps: 1,
    };

    expect(summarizeNamesOfAllahProgress(progress)).toEqual({
      total: 99,
      learned: 2,
      learning: 2,
      tricky: 1,
      new: 95,
    });
  });
});

const NOW = new Date("2026-06-15T12:00:00.000Z");
const DAY = 24 * 60 * 60 * 1000;

function startName(
  progress: UserProgress,
  index: number,
  opts: { mastery?: Mastery; dueOffsetDays?: number } = {},
) {
  const due = new Date(NOW.getTime() + (opts.dueOffsetDays ?? 1) * DAY);
  progress.words[NAMES_OF_ALLAH_WORD_IDS[index]] = {
    attempts: 1,
    correct: 1,
    streak: 1,
    mastery: opts.mastery ?? 1,
    lastSeen: "2026-06-01T00:00:00.000Z",
    nextDue: due.toISOString(),
  };
}

describe("Names of Allah sets", () => {
  test("splits 99 names into 11 sets in list order", () => {
    const sets = getNamesOfAllahSets();
    expect(sets).toHaveLength(11);
    expect(sets.flat().map((n) => n.id)).toEqual(NAMES_OF_ALLAH.map((n) => n.id));
  });

  test("set sizes are [9,9,9,9,9,9,9,9,10,8,9]", () => {
    expect(getNamesOfAllahSets().map((s) => s.length)).toEqual([9, 9, 9, 9, 9, 9, 9, 9, 10, 8, 9]);
  });

  test("no pair crosses a set boundary", () => {
    for (const [a, b] of NAME_PAIRS) {
      expect(setIndexForNameId(a)).toBeGreaterThan(-1);
      expect(setIndexForNameId(a)).toBe(setIndexForNameId(b));
    }
  });

  test("units total 94 (99 minus five merged pairs) and cover all 99 names once", () => {
    const units = getNameUnits();
    expect(units).toHaveLength(94);
    expect(units.flatMap((u) => u.names.map((n) => n.id))).toEqual(NAMES_OF_ALLAH.map((n) => n.id));
    const pair = units.find((u) => u.id === "pair__al-qabid__al-basit");
    expect(pair?.wordIds).toEqual(["names-of-allah__al-qabid", "names-of-allah__al-basit"]);
    expect(getSetUnits(8).flatMap((u) => u.names)).toEqual(getNamesOfAllahSets()[8]);
  });

  test("setIndexForNameId", () => {
    expect(setIndexForNameId(NAMES_OF_ALLAH[0].id)).toBe(0);
    expect(setIndexForNameId(NAMES_OF_ALLAH[9].id)).toBe(1);
    expect(setIndexForNameId("al-muntaqim")).toBe(8);
    expect(setIndexForNameId("al-afuw")).toBe(8);
    expect(setIndexForNameId("ar-rauf")).toBe(9);
    expect(setIndexForNameId("nope")).toBe(-1);
  });

  test("fresh learner has nothing due", () => {
    const p = emptyProgress();
    expect(getDueNameIds(p, NOW)).toEqual([]);
    expect(hasStartedNames(p)).toBe(false);
  });

  test("legacy progress counts started names per set", () => {
    const p = emptyProgress();
    for (let i = 0; i < 15; i += 1) startName(p, i, { mastery: i < 5 ? 3 : 1 });
    expect(hasStartedNames(p)).toBe(true);
    const sets = getNameSetProgress(p);
    expect(sets[0]).toMatchObject({ index: 0, number: 1, started: 9, total: 9 });
    expect(sets[1]).toMatchObject({ index: 1, number: 2, started: 6, total: 9 });
    expect(sets[2].started).toBe(0);
  });

  test("due names are started names past nextDue, most overdue first", () => {
    const p = emptyProgress();
    startName(p, 0, { dueOffsetDays: -1 });
    startName(p, 1, { dueOffsetDays: -7 });
    startName(p, 2, { dueOffsetDays: 1 });
    expect(getDueNameIds(p, NOW)).toEqual([
      NAMES_OF_ALLAH_WORD_IDS[1],
      NAMES_OF_ALLAH_WORD_IDS[0],
    ]);
  });

  test("known counts mastery >= 2", () => {
    const p = emptyProgress();
    startName(p, 0, { mastery: 1 });
    startName(p, 1, { mastery: 2 });
    startName(p, 2, { mastery: 3 });
    expect(getNameSetProgress(p)[0]).toMatchObject({ started: 3, known: 2 });
  });
});

describe("Names of Allah session deck", () => {
  const TODAY = localDateIso(NOW);
  const YESTERDAY = localDateIso(new Date(NOW.getTime() - DAY));
  const SETS = getNamesOfAllahSets();
  const idsOfSet = (setIndex: number) => SETS[setIndex].map(nameOfAllahWordId);
  const PAIR_SET = setIndexForNameId("al-qabid");
  const PAIR_UNIT = getNameUnits().find((u) => u.id === "pair__al-qabid__al-basit")!;

  function rec(
    progress: UserProgress,
    wordId: string,
    opts: {
      reps?: number;
      firstSeenDay?: string;
      dueOffsetDays?: number;
      lastCorrectDay?: string;
      attempts?: number;
      correct?: number;
      now?: Date;
    } = {},
  ) {
    const now = opts.now ?? NOW;
    progress.words[wordId] = {
      attempts: opts.attempts ?? 1,
      correct: opts.correct ?? 1,
      streak: 1,
      mastery: (opts.reps ?? 1) >= 3 ? 2 : 1,
      lastSeen: "2026-06-01T00:00:00.000Z",
      nextDue: new Date(now.getTime() + (opts.dueOffsetDays ?? 1) * DAY).toISOString(),
      intervalDays: 1,
      learningReps: opts.reps ?? 1,
      firstSeenDay: opts.firstSeenDay ?? YESTERDAY,
      ...(opts.lastCorrectDay ? { lastCorrectDay: opts.lastCorrectDay } : {}),
    };
  }

  /** Graduated, not due, correct today: never picked as due or still-learning. */
  function settle(progress: UserProgress, wordIds: string[]) {
    for (const id of wordIds) rec(progress, id, { reps: 3, lastCorrectDay: TODAY });
  }

  const recall = (deck: { questions: ExerciseQuestion[] }) =>
    deck.questions.filter((q) => !q.intro && q.kind !== "match-pairs");
  const intros = (deck: { questions: ExerciseQuestion[] }) =>
    deck.questions.filter((q) => q.intro);
  const idsOf = (q: ExerciseQuestion) => q.wordIds ?? (q.wordId ? [q.wordId] : []);

  test("fresh learner: 3 intro cards, 3 recall questions, a match round; requeues misses", () => {
    const deck = buildNamesOfAllahSessionDeck(emptyProgress(), { now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.id).toBe("deck-names-of-allah");
    expect(deck.topicSlug).toBe(NAMES_OF_ALLAH_TOPIC_SLUG);
    expect(deck.title).toBe("Names of Allah · Set 1 of 11");
    expect(deck.setNumber).toBe(1);
    expect(deck.requeueMisses).toBe(true);
    expect(deck.questions.map((q) => q.kind)).toEqual([
      "flashcard",
      "flashcard",
      "flashcard",
      "multiple-choice-ar-to-en",
      "multiple-choice-ar-to-en",
      "multiple-choice-ar-to-en",
      "match-pairs",
    ]);
    const cards = intros(deck);
    expect(cards.map((q) => q.wordId)).toEqual(NAMES_OF_ALLAH_WORD_IDS.slice(0, 3));
    expect(cards.every((q) => q.showAudio === false)).toBe(true);
    expect(cards[0]).toMatchObject({
      promptArabic: NAMES_OF_ALLAH[0].arabic,
      promptHint: NAMES_OF_ALLAH[0].transliteration,
      prompt: NAMES_OF_ALLAH[0].shortMeaning,
      answerDetail: NAMES_OF_ALLAH[0].explanation,
      sourceLabel: nameOfAllahSourceLabel(NAMES_OF_ALLAH[0]),
    });
    expect(new Set(recall(deck).map((q) => q.wordId))).toEqual(
      new Set(NAMES_OF_ALLAH_WORD_IDS.slice(0, 3)),
    );
    expect(deck.questions[6].pairs).toHaveLength(3);
    expect(new Set(deck.questions.map((q) => q.id)).size).toBe(deck.questions.length);
  });

  test("continue introduces at most 3 units: intros first, then reviews, then new recall", () => {
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    rec(p, set0[0], { reps: 3, dueOffsetDays: -2 });
    rec(p, set0[1], { reps: 1, lastCorrectDay: YESTERDAY });
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "continue", now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.questions.slice(0, 3).map((q) => [q.intro, q.wordId])).toEqual(
      set0.slice(2, 5).map((id) => [true, id]),
    );
    expect(deck.questions[3]).toMatchObject({ wordId: set0[0], kind: "multiple-choice-ar-to-en" });
    expect(deck.questions[4]).toMatchObject({ wordId: set0[1], kind: "multiple-choice-ar-to-en" });
    expect(new Set(deck.questions.slice(5, 8).map((q) => q.wordId))).toEqual(
      new Set(set0.slice(2, 5)),
    );
    expect(deck.questions[8].kind).toBe("match-pairs");
  });

  test("reviews sit between a new name's intro and its recall, even with one new unit", () => {
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    rec(p, set0[0], { reps: 3, dueOffsetDays: -1 });
    rec(p, set0[1], { firstSeenDay: TODAY, lastCorrectDay: TODAY });
    rec(p, set0[2], { firstSeenDay: TODAY, lastCorrectDay: TODAY });
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    const introAt = deck.questions.findIndex((q) => q.intro && q.wordId === set0[3]);
    const recallAt = deck.questions.findIndex((q) => !q.intro && q.wordId === set0[3]);
    expect(introAt).toBe(0);
    expect(recallAt).toBeGreaterThan(introAt + 1);
    expect(deck.questions.slice(introAt + 1, recallAt).some((q) => !q.intro)).toBe(true);
  });

  test("a half-started pair is still new: introduced and quizzed together", () => {
    const pairSet = setIndexForNameId("al-muntaqim");
    const pair = getNameUnits().find((u) => u.id === "pair__al-muntaqim__al-afuw")!;
    const p = emptyProgress();
    for (let s = 0; s < pairSet; s += 1) settle(p, idsOfSet(s));
    // Old 9-name sets split this pair: al-Muntaqim started, al-ʿAfuww never seen.
    settle(p, idsOfSet(pairSet).filter((id) => !pair.wordIds.includes(id)));
    rec(p, pair.wordIds[0], { reps: 1, lastCorrectDay: YESTERDAY, dueOffsetDays: -1 });

    const plan = getNamesPlan(p, { pace: 3, now: NOW });
    expect(plan.primary).toEqual({ kind: "continue", setIndex: pairSet });
    expect(plan.dueCount).toBe(0);
    expect(plan.learningCount).toBe(0);
    expect(isSetReady(p, pairSet)).toBe(false);

    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(intros(deck).map(idsOf)).toEqual([pair.wordIds]);
    expect(recall(deck).map(idsOf)).toEqual([pair.wordIds]);

    const keep = buildNamesOfAllahSessionDeck(p, { mode: "keep", now: NOW });
    expect(keep).toBeNull();
    const set = buildNamesOfAllahSessionDeck(p, { mode: "set", setIndex: pairSet, now: NOW });
    expect(intros(set!).map(idsOf)).toEqual([pair.wordIds]);
    expect(recall(set!).filter((q) => q.wordIds)).toHaveLength(1);
    expect(recall(set!).some((q) => q.wordId === pair.wordIds[0])).toBe(false);
  });

  test("continue introduces only the pace left today", () => {
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    rec(p, set0[0], { firstSeenDay: TODAY, lastCorrectDay: TODAY });
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(intros(deck).map((q) => q.wordId)).toEqual(set0.slice(1, 3));
  });

  test("continue introduces nothing once 3 units were introduced today", () => {
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    set0.slice(0, 3).forEach((id) => rec(p, id, { firstSeenDay: TODAY }));
    rec(p, set0[0], { firstSeenDay: TODAY, lastCorrectDay: YESTERDAY });
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(intros(deck)).toHaveLength(0);
    expect(deck.title).toBe("Names of Allah · Review");
    expect(deck.setNumber).toBe(0);

    set0.slice(0, 3).forEach((id) => rec(p, id, { firstSeenDay: TODAY, lastCorrectDay: TODAY }));
    expect(buildNamesOfAllahSessionDeck(p, { now: NOW })).toBeNull();
  });

  test("continue moves to the next set once the active set is ready", () => {
    const p = emptyProgress();
    settle(p, idsOfSet(0));
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.title).toBe("Names of Allah · Set 2 of 11");
    expect(deck.setNumber).toBe(2);
    expect(intros(deck).map((q) => q.wordId)).toEqual(idsOfSet(1).slice(0, 3));
  });

  test("continue on a fully introduced set that is not ready introduces nothing", () => {
    const p = emptyProgress();
    idsOfSet(0).forEach((id) => rec(p, id, { reps: 1, lastCorrectDay: YESTERDAY }));
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(intros(deck)).toHaveLength(0);
    expect(recall(deck)).toHaveLength(6);
  });

  test("due reviews come most overdue first, capped at 8", () => {
    const p = emptyProgress();
    const ids = [...idsOfSet(0), ...idsOfSet(1)];
    ids.slice(0, 12).forEach((id, i) => rec(p, id, { reps: 3, dueOffsetDays: -1 - i }));
    settle(p, ids.slice(12));
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "keep", now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(recall(deck).map((q) => q.wordId)).toEqual(ids.slice(4, 12).reverse());
  });

  test("keep has no intro cards", () => {
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    set0.slice(0, 4).forEach((id) => rec(p, id, { reps: 1, lastCorrectDay: YESTERDAY }));
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "keep", now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(intros(deck)).toHaveLength(0);
    expect(recall(deck).map((q) => q.wordId)).toEqual(set0.slice(0, 4));
    expect(deck.title).toBe("Names of Allah · Set 1 of 11");
  });

  test("still-learning names are capped at 6 and skip names already due", () => {
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    set0.forEach((id) => rec(p, id, { reps: 1, lastCorrectDay: YESTERDAY }));
    rec(p, set0[8], { reps: 1, lastCorrectDay: YESTERDAY, dueOffsetDays: -1 });
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "keep", now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(recall(deck).map((q) => q.wordId)).toEqual([set0[8], ...set0.slice(0, 6)]);
  });

  test("still-learning correct today are skipped", () => {
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    set0.forEach((id, i) =>
      rec(p, id, { reps: 1, lastCorrectDay: i < 7 ? TODAY : YESTERDAY }),
    );
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "keep", now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(recall(deck).map((q) => q.wordId)).toEqual(set0.slice(7));
    expect(deck.questions.some((q) => q.kind === "match-pairs")).toBe(false);

    set0.forEach((id) => rec(p, id, { reps: 1, lastCorrectDay: TODAY }));
    expect(buildNamesOfAllahSessionDeck(p, { mode: "keep", now: NOW })).toBeNull();
  });

  test("still-learning uses the local date at the day boundary", () => {
    const lateNight = new Date(2026, 5, 15, 23, 30);
    const earlyMorning = new Date(2026, 5, 16, 0, 30);
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    rec(p, set0[0], {
      reps: 1,
      lastCorrectDay: localDateIso(lateNight),
      firstSeenDay: localDateIso(lateNight),
      now: lateNight,
    });
    set0.slice(1).forEach((id) =>
      // Due well after the test's day, so only the still-learning name is left.
      rec(p, id, { reps: 3, lastCorrectDay: localDateIso(lateNight), now: lateNight, dueOffsetDays: 5 }),
    );
    expect(buildNamesOfAllahSessionDeck(p, { mode: "keep", now: lateNight })).toBeNull();
    const next = buildNamesOfAllahSessionDeck(p, { mode: "keep", now: earlyMorning });
    if (!next) throw new Error("expected a deck after local midnight");
    expect(recall(next).map((q) => q.wordId)).toEqual([set0[0]]);
  });

  test("pace resets at local midnight", () => {
    const lateNight = new Date(2026, 5, 15, 23, 30);
    const earlyMorning = new Date(2026, 5, 16, 0, 30);
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    set0.slice(0, 3).forEach((id) =>
      rec(p, id, {
        firstSeenDay: localDateIso(lateNight),
        lastCorrectDay: localDateIso(lateNight),
        now: lateNight,
      }),
    );
    expect(buildNamesOfAllahSessionDeck(p, { now: lateNight })).toBeNull();
    const next = buildNamesOfAllahSessionDeck(p, { now: earlyMorning });
    if (!next) throw new Error("expected a deck after local midnight");
    expect(intros(next).map((q) => q.wordId)).toEqual(set0.slice(3, 6));
  });

  test("pair intro card and recall question cover both names", () => {
    const p = emptyProgress();
    for (let s = 0; s < PAIR_SET; s += 1) settle(p, idsOfSet(s));
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    const [a, b] = PAIR_UNIT.names;
    const card = intros(deck).find((q) => q.wordIds?.length === 2);
    expect(card).toMatchObject({
      kind: "flashcard",
      intro: true,
      wordIds: PAIR_UNIT.wordIds,
      promptArabic: `${a.arabic} ${b.arabic}`,
      prompt: `${a.shortMeaning}, ${b.shortMeaning}`,
    });
    expect(card?.wordId).toBeUndefined();
  });

  test("pair recall question has wordIds of both names and no wordId", () => {
    const p = emptyProgress();
    // Earlier sets learned and the pair's set fully introduced: the pair's set is active.
    for (let s = 0; s < PAIR_SET; s += 1) settle(p, idsOfSet(s));
    settle(p, idsOfSet(PAIR_SET));
    for (const id of PAIR_UNIT.wordIds) rec(p, id, { reps: 1, lastCorrectDay: YESTERDAY });
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "keep", now: NOW });
    if (!deck) throw new Error("expected a deck");
    const [a, b] = PAIR_UNIT.names;
    const q = recall(deck).find((question) => question.wordIds);
    if (!q) throw new Error("expected a pair question");
    expect(q.wordIds).toEqual(PAIR_UNIT.wordIds);
    expect(q.wordId).toBeUndefined();
    expect(q.kind).toBe("multiple-choice-ar-to-en");
    expect(q.promptArabic).toBe(`${a.arabic} ${b.arabic}`);
    const options = q.options ?? [];
    expect(options).toHaveLength(4);
    const correct = options.find((o) => o.id === q.correctAnswerId);
    expect(correct?.text).toBe(`${a.shortMeaning}, ${b.shortMeaning}`);
    const otherPairMeanings = getNameUnits()
      .filter((u) => u.names.length === 2 && u.id !== PAIR_UNIT.id)
      .map((u) => u.names.map((n) => n.shortMeaning).join(", "));
    for (const option of options.filter((o) => o !== correct)) {
      expect(otherPairMeanings).toContain(option.text);
    }
    // Deterministic for the same day.
    const again = buildNamesOfAllahSessionDeck(p, { mode: "keep", now: NOW });
    expect(recall(again!).find((question) => question.wordIds)?.options).toEqual(options);
  });

  test("pair unit counts as one toward pace", () => {
    const p = emptyProgress();
    for (let s = 0; s < PAIR_SET; s += 1) settle(p, idsOfSet(s));
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    const units = getSetUnits(PAIR_SET).slice(0, 3);
    expect(units.some((u) => u.names.length === 2)).toBe(true);
    expect(intros(deck).map(idsOf)).toEqual(units.map((u) => u.wordIds));
    const recalled = recall(deck).flatMap(idsOf);
    expect(new Set(recalled)).toEqual(new Set(units.flatMap((u) => u.wordIds)));

    // A pair (both names) introduced today uses one unit of pace, not two.
    const q = emptyProgress();
    for (let s = 0; s < PAIR_SET; s += 1) settle(q, idsOfSet(s));
    for (const id of PAIR_UNIT.wordIds) rec(q, id, { firstSeenDay: TODAY, lastCorrectDay: TODAY });
    const after = buildNamesOfAllahSessionDeck(q, { now: NOW });
    expect(intros(after!)).toHaveLength(2);
  });

  test("pair match tile shows the joined text", () => {
    const p = emptyProgress();
    for (let s = 0; s < PAIR_SET; s += 1) settle(p, idsOfSet(s));
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    const match = deck!.questions.find((q) => q.kind === "match-pairs");
    const [a, b] = PAIR_UNIT.names;
    expect(match?.pairs).toContainEqual(
      expect.objectContaining({
        leftText: `${a.arabic} ${b.arabic}`,
        rightText: `${a.shortMeaning}, ${b.shortMeaning}`,
      }),
    );
  });

  test("tricky deck contains only tricky units, max 12", () => {
    const p = emptyProgress();
    const ids = [...idsOfSet(0), ...idsOfSet(1)];
    ids.slice(0, 14).forEach((id) =>
      rec(p, id, { reps: 1, attempts: 6, correct: 2, dueOffsetDays: -1 }),
    );
    ids.slice(14).forEach((id) => rec(p, id, { reps: 1, dueOffsetDays: -1 }));
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "tricky", now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.title).toBe("Names of Allah · Tricky names");
    expect(intros(deck)).toHaveLength(0);
    const asked = recall(deck).map((q) => q.wordId!);
    expect(asked).toHaveLength(12);
    for (const id of asked) expect(isTrickyName(p, id)).toBe(true);
    // Recall questions only: no match round, even with 3+ units.
    expect(deck.questions.some((q) => q.kind === "match-pairs")).toBe(false);
    expect(deck.questions).toHaveLength(12);

    expect(buildNamesOfAllahSessionDeck(emptyProgress(), { mode: "tricky", now: NOW })).toBeNull();
  });

  test("move introduces from the next set even with pace used", () => {
    const p = emptyProgress();
    idsOfSet(0).forEach((id) => rec(p, id, { reps: 1, firstSeenDay: TODAY, lastCorrectDay: TODAY }));
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "move", now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.title).toBe("Names of Allah · Set 2 of 11");
    expect(deck.setNumber).toBe(2);
    expect(intros(deck).map((q) => q.wordId)).toEqual(idsOfSet(1).slice(0, 3));
  });

  test("more introduces from the first set with new names, titled by that set", () => {
    const p = emptyProgress();
    idsOfSet(0).slice(0, 3).forEach((id) =>
      rec(p, id, { firstSeenDay: TODAY, lastCorrectDay: TODAY }),
    );
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "more", now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.title).toBe("Names of Allah · Set 1 of 11");
    expect(deck.setNumber).toBe(1);
    expect(intros(deck).map((q) => q.wordId)).toEqual(idsOfSet(0).slice(3, 6));
  });

  test("custom pace changes how many units continue introduces", () => {
    const deck = buildNamesOfAllahSessionDeck(emptyProgress(), { pace: 5, now: NOW });
    expect(intros(deck!)).toHaveLength(5);
  });

  test("set mode on a fully introduced set practises the whole set", () => {
    const p = emptyProgress();
    settle(p, idsOfSet(0));
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "set", setIndex: 0, now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.setNumber).toBe(1);
    expect(intros(deck)).toHaveLength(0);
    expect(new Set(recall(deck).map((q) => q.wordId))).toEqual(new Set(idsOfSet(0)));
  });

  test("setIndex without a mode behaves as set mode", () => {
    const p = emptyProgress();
    idsOfSet(1).slice(0, 2).forEach((id) => rec(p, id, { lastCorrectDay: TODAY }));
    const deck = buildNamesOfAllahSessionDeck(p, { setIndex: 1, now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.title).toBe("Names of Allah · Set 2 of 11");
    expect(intros(deck).map((q) => q.wordId)).toEqual(idsOfSet(1).slice(2, 5));
    expect(new Set(recall(deck).map((q) => q.wordId))).toEqual(new Set(idsOfSet(1).slice(0, 5)));
  });

  test("set mode on the current set does not go past today's pace", () => {
    const p = emptyProgress();
    const set0 = idsOfSet(0);
    set0.slice(0, 3).forEach((id) => rec(p, id, { firstSeenDay: TODAY, lastCorrectDay: TODAY }));
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "set", setIndex: 0, now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(intros(deck)).toHaveLength(0);
    expect(new Set(recall(deck).map((q) => q.wordId))).toEqual(new Set(set0.slice(0, 3)));
  });

  test("set mode on an untouched set opens with a pace's worth even when today's pace is used", () => {
    const p = emptyProgress();
    idsOfSet(0).slice(0, 3).forEach((id) => rec(p, id, { firstSeenDay: TODAY, lastCorrectDay: TODAY }));
    const deck = buildNamesOfAllahSessionDeck(p, { mode: "set", setIndex: 10, now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(intros(deck)).toHaveLength(3);
  });

  test("match round omitted under 3 units and capped at 6 tiles", () => {
    const p = emptyProgress();
    idsOfSet(0).forEach((id) => rec(p, id, { reps: 1, lastCorrectDay: TODAY }));
    rec(p, idsOfSet(0)[0], { reps: 1, lastCorrectDay: YESTERDAY });
    rec(p, idsOfSet(0)[1], { reps: 1, lastCorrectDay: YESTERDAY });
    const small = buildNamesOfAllahSessionDeck(p, { mode: "keep", now: NOW });
    expect(small!.questions.some((q) => q.kind === "match-pairs")).toBe(false);

    const big = buildNamesOfAllahSessionDeck(emptyProgress(), { pace: 9, now: NOW });
    const match = big!.questions.filter((q) => q.kind === "match-pairs");
    expect(match).toHaveLength(1);
    expect(match[0].pairs).toHaveLength(6);
  });

  test("every question for a name uses the names-of-allah__ word id", () => {
    const p = emptyProgress();
    for (let s = 0; s < PAIR_SET; s += 1) settle(p, idsOfSet(s));
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    for (const q of deck.questions) {
      for (const id of idsOf(q)) expect(id.startsWith("names-of-allah__")).toBe(true);
    }
  });
});

describe("Names of Allah end-screen nudge", () => {
  test("no nudge before any name is started", () => {
    expect(getNamesNudge(emptyProgress(), { now: NOW })).toBeNull();
  });

  test("shown at most once per day", () => {
    const store = new Map<string, string>();
    const storage = {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    };
    expect(shouldShowNamesNudge(storage, "2026-06-15")).toBe(true);
    markNamesNudgeShown(storage, "2026-06-15");
    expect(shouldShowNamesNudge(storage, "2026-06-15")).toBe(false);
    expect(shouldShowNamesNudge(storage, "2026-06-16")).toBe(true);
  });

  test("storage errors never break the end screen", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(shouldShowNamesNudge(broken, "2026-06-15")).toBe(true);
    expect(() => markNamesNudgeShown(broken, "2026-06-15")).not.toThrow();
  });
});

describe("Names of Allah learner plan", () => {
  const TODAY = localDateIso(NOW);
  const YESTERDAY = localDateIso(new Date(NOW.getTime() - DAY));
  const SETS = getNamesOfAllahSets();

  function record(
    progress: UserProgress,
    wordId: string,
    opts: {
      reps?: number;
      firstSeenDay?: string;
      dueOffsetDays?: number;
      lastCorrectDay?: string;
      attempts?: number;
      correct?: number;
    } = {},
  ) {
    progress.words[wordId] = {
      attempts: opts.attempts ?? 1,
      correct: opts.correct ?? 1,
      streak: 1,
      mastery: (opts.reps ?? 0) >= 3 ? 2 : 1,
      lastSeen: "2026-06-01T00:00:00.000Z",
      nextDue: new Date(NOW.getTime() + (opts.dueOffsetDays ?? 1) * DAY).toISOString(),
      intervalDays: 1,
      learningReps: opts.reps ?? 0,
      firstSeenDay: opts.firstSeenDay ?? YESTERDAY,
      ...(opts.lastCorrectDay ? { lastCorrectDay: opts.lastCorrectDay } : {}),
    };
  }

  function idsOfSet(setIndex: number): string[] {
    return SETS[setIndex].map(nameOfAllahWordId);
  }

  function fillSet(
    progress: UserProgress,
    setIndex: number,
    opts: Parameters<typeof record>[2] = {},
  ) {
    for (const id of idsOfSet(setIndex)) record(progress, id, opts);
  }

  test("learningRepsOf derives legacy records from the mastery ladder", () => {
    const base = {
      attempts: 1,
      correct: 1,
      lastSeen: NOW.toISOString(),
      nextDue: NOW.toISOString(),
    };
    expect(learningRepsOf({ ...base, streak: 0, mastery: 0 })).toBe(0);
    expect(learningRepsOf({ ...base, streak: 1, mastery: 1 })).toBe(1);
    expect(learningRepsOf({ ...base, streak: 2, mastery: 2 })).toBe(3);
    expect(learningRepsOf({ ...base, streak: 0, mastery: 1, learningReps: 2, intervalDays: 1 })).toBe(2);
  });

  test("getNameState: new, learning, solid, learned", () => {
    const progress = emptyProgress();
    const [a, b, c, d, e] = NAMES_OF_ALLAH_WORD_IDS;
    record(progress, b, { reps: 0 });
    record(progress, c, { reps: 1 });
    record(progress, d, { reps: 2 });
    record(progress, e, { reps: 3 });
    expect(getNameState(progress, a)).toBe("new");
    expect(getNameState(progress, b)).toBe("learning");
    expect(getNameState(progress, c)).toBe("learning");
    expect(getNameState(progress, d)).toBe("solid");
    expect(getNameState(progress, e)).toBe("learned");
  });

  test("isTrickyName: started, not graduated, missed 3+ times", () => {
    const progress = emptyProgress();
    const [a, b, c, d] = NAMES_OF_ALLAH_WORD_IDS;
    record(progress, a, { reps: 1, attempts: 5, correct: 2 });
    record(progress, b, { reps: 1, attempts: 4, correct: 2 });
    record(progress, c, { reps: 3, attempts: 9, correct: 3 });
    expect(isTrickyName(progress, a)).toBe(true);
    expect(isTrickyName(progress, b)).toBe(false);
    expect(isTrickyName(progress, c)).toBe(false);
    expect(isTrickyName(progress, d)).toBe(false);
  });

  test("getActiveSetIndex: first set with new names; the set before it while that one is untouched", () => {
    const progress = emptyProgress();
    expect(getActiveSetIndex(progress)).toBe(0);
    record(progress, idsOfSet(0)[0]);
    expect(getActiveSetIndex(progress)).toBe(0);
    // Set 1 fully introduced, Set 2 untouched: still Set 1 (keep or move on).
    fillSet(progress, 0);
    expect(getActiveSetIndex(progress)).toBe(0);
    // Moved on: Set 2 has a started name.
    record(progress, idsOfSet(1)[0]);
    expect(getActiveSetIndex(progress)).toBe(1);
    // Every name introduced: the last set.
    for (let set = 1; set < NAMES_OF_ALLAH_SET_COUNT; set += 1) fillSet(progress, set);
    expect(getActiveSetIndex(progress)).toBe(NAMES_OF_ALLAH_SET_COUNT - 1);
  });

  test("getActiveSetIndex: practising a later set out of order does not move the active set", () => {
    const progress = emptyProgress();
    record(progress, idsOfSet(0)[0]);
    idsOfSet(10).slice(0, 3).forEach((id) => record(progress, id));
    expect(getActiveSetIndex(progress)).toBe(0);
    fillSet(progress, 0);
    fillSet(progress, 1);
    record(progress, idsOfSet(3)[0]);
    // Set 3 untouched, Set 2 fully introduced: the decision point is Set 2.
    expect(getActiveSetIndex(progress)).toBe(1);
  });

  test("isSetReady: all introduced and at least 7 names solid or learned", () => {
    const progress = emptyProgress();
    const ids = idsOfSet(0);
    ids.forEach((id, i) => record(progress, id, { reps: i < 6 ? 2 : 1 }));
    expect(isSetReady(progress, 0)).toBe(false);
    record(progress, ids[6], { reps: 3 });
    expect(isSetReady(progress, 0)).toBe(true);
    delete progress.words[ids[8]];
    expect(isSetReady(progress, 0)).toBe(false);
  });

  test("unitsIntroducedToday counts a pair once", () => {
    const progress = emptyProgress();
    const pair = getNameUnits().find((unit) => unit.names.length === 2)!;
    for (const id of pair.wordIds) record(progress, id, { firstSeenDay: TODAY });
    record(progress, NAMES_OF_ALLAH_WORD_IDS[0], { firstSeenDay: TODAY });
    record(progress, NAMES_OF_ALLAH_WORD_IDS[1], { firstSeenDay: YESTERDAY });
    const legacy = NAMES_OF_ALLAH_WORD_IDS[2];
    record(progress, legacy);
    delete progress.words[legacy].firstSeenDay;
    expect(unitsIntroducedToday(progress, TODAY)).toBe(2);
  });

  test("row 1: active set has new names and pace left -> continue(A)", () => {
    const progress = emptyProgress();
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.activeSet).toBe(0);
    expect(plan.paceLeft).toBe(3);
    expect(plan.primary).toEqual({ kind: "continue", setIndex: 0 });
    expect(plan.secondary).toBeNull();

    const ids = idsOfSet(0);
    ids.slice(0, 2).forEach((id) => record(progress, id, { firstSeenDay: TODAY }));
    const partway = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(partway.paceLeft).toBe(1);
    expect(partway.primary).toEqual({ kind: "continue", setIndex: 0 });
  });

  test("row 2: active set fully introduced and ready, pace left -> continue(A+1)", () => {
    const progress = emptyProgress();
    fillSet(progress, 0, { reps: 2 });
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.activeSet).toBe(0);
    expect(plan.ready).toBe(true);
    expect(plan.primary).toEqual({ kind: "continue", setIndex: 1 });
    expect(plan.secondary).toBeNull();
  });

  test("row 3: active set fully introduced, not ready -> keep(A) / move(A+1), even with no pace left", () => {
    const progress = emptyProgress();
    fillSet(progress, 0, { reps: 1 });
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.ready).toBe(false);
    expect(plan.primary).toEqual({ kind: "keep", setIndex: 0 });
    expect(plan.secondary).toEqual({ kind: "move", setIndex: 1 });

    fillSet(progress, 0, { reps: 1, firstSeenDay: TODAY });
    const noPace = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(noPace.paceLeft).toBe(0);
    expect(noPace.primary).toEqual({ kind: "keep", setIndex: 0 });
    expect(noPace.secondary).toEqual({ kind: "move", setIndex: 1 });
  });

  test("set fully introduced today, not ready, nothing due -> done / move (no empty keep loop)", () => {
    const progress = emptyProgress();
    fillSet(progress, 0, { reps: 1, firstSeenDay: TODAY, lastCorrectDay: TODAY });
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.ready).toBe(false);
    expect(plan.primary).toEqual({ kind: "done" });
    expect(plan.secondary).toEqual({ kind: "move", setIndex: 1 });
    expect(buildNamesOfAllahSessionDeck(progress, { mode: "keep", now: NOW })).toBeNull();
  });

  test("set fully introduced today, not ready, one name due -> keep / move", () => {
    const progress = emptyProgress();
    fillSet(progress, 0, { reps: 1, firstSeenDay: TODAY, lastCorrectDay: TODAY });
    record(progress, idsOfSet(0)[0], {
      reps: 1,
      firstSeenDay: TODAY,
      lastCorrectDay: TODAY,
      dueOffsetDays: -1,
    });
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.primary).toEqual({ kind: "keep", setIndex: 0 });
    expect(plan.secondary).toEqual({ kind: "move", setIndex: 1 });
    expect(buildNamesOfAllahSessionDeck(progress, { mode: "keep", now: NOW })).not.toBeNull();
  });

  test("row 4: pace used with something reviewable -> review(count) / more", () => {
    const progress = emptyProgress();
    const ids = idsOfSet(0);
    // Three introduced today (still learning, answered correctly today).
    ids.slice(0, 3).forEach((id) =>
      record(progress, id, { firstSeenDay: TODAY, lastCorrectDay: TODAY }),
    );
    // Earlier names: one due, one still learning and not correct today.
    record(progress, ids[3], { reps: 3, dueOffsetDays: -1 });
    record(progress, ids[4], { reps: 1, lastCorrectDay: YESTERDAY });
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.paceLeft).toBe(0);
    expect(plan.dueCount).toBe(1);
    expect(plan.learningCount).toBe(1);
    expect(plan.primary).toEqual({ kind: "review", count: 2, sessionCount: 2 });
    expect(plan.secondary).toEqual({ kind: "more" });
  });

  test("row 4: a due still-learning name is counted once", () => {
    const progress = emptyProgress();
    const ids = idsOfSet(0);
    ids.slice(0, 3).forEach((id) =>
      record(progress, id, { firstSeenDay: TODAY, lastCorrectDay: TODAY }),
    );
    record(progress, ids[3], { reps: 1, dueOffsetDays: -1 });
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.primary).toEqual({ kind: "review", count: 1, sessionCount: 1 });
  });

  test("review label counts only what one session asks; count keeps every reviewable name", () => {
    const progress = emptyProgress();
    fillSet(progress, 0, { reps: 3, dueOffsetDays: -1 });
    idsOfSet(1).forEach((id, i) =>
      record(progress, id, { reps: 3, firstSeenDay: TODAY, dueOffsetDays: i < 3 ? -1 : 1 }),
    );
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.paceLeft).toBe(0);
    expect(plan.primary).toMatchObject({ kind: "review", count: 12 });
    const deck = buildNamesOfAllahSessionDeck(progress, { mode: "continue", now: NOW });
    if (!deck) throw new Error("expected a deck");
    const askedNames = deck.questions
      .filter((q) => !q.intro && q.kind !== "match-pairs")
      .flatMap((q) => q.wordIds ?? (q.wordId ? [q.wordId] : []));
    expect(askedNames.length).toBeLessThan(12);
    expect(plan.primary).toEqual({ kind: "review", count: 12, sessionCount: askedNames.length });
    expect(namesPrimaryAction(plan.primary).label).toBe(`Review ${askedNames.length} names`);
  });

  test("fully introduced and ready, no pace left, not the last set -> review/done, not continue", () => {
    const progress = emptyProgress();
    fillSet(progress, 0, { reps: 2, firstSeenDay: TODAY, lastCorrectDay: TODAY });
    const done = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(done.ready).toBe(true);
    expect(done.paceLeft).toBe(0);
    expect(done.primary).toEqual({ kind: "done" });
    expect(done.secondary).toEqual({ kind: "more" });

    record(progress, idsOfSet(0)[0], {
      reps: 2,
      firstSeenDay: TODAY,
      lastCorrectDay: TODAY,
      dueOffsetDays: -1,
    });
    const review = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(review.primary).toEqual({ kind: "review", count: 1, sessionCount: 1 });
    expect(review.secondary).toEqual({ kind: "more" });
  });

  test("row 5: pace used, nothing reviewable -> done / more", () => {
    const progress = emptyProgress();
    idsOfSet(0)
      .slice(0, 3)
      .forEach((id) => record(progress, id, { firstSeenDay: TODAY, lastCorrectDay: TODAY }));
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.primary).toEqual({ kind: "done" });
    expect(plan.secondary).toEqual({ kind: "more" });
  });

  test("tricky names are counted", () => {
    const progress = emptyProgress();
    record(progress, NAMES_OF_ALLAH_WORD_IDS[0], { reps: 1, attempts: 6, correct: 2 });
    expect(getNamesPlan(progress, { pace: 3, now: NOW }).trickyCount).toBe(1);
  });

  test("last set fully introduced and not ready -> review rows only, no move", () => {
    const progress = emptyProgress();
    for (let s = 0; s < NAMES_OF_ALLAH_SET_COUNT; s += 1) fillSet(progress, s, { reps: 3 });
    fillSet(progress, NAMES_OF_ALLAH_SET_COUNT - 1, { reps: 1, lastCorrectDay: TODAY });
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.activeSet).toBe(NAMES_OF_ALLAH_SET_COUNT - 1);
    expect(plan.primary).toEqual({ kind: "done" });
    expect(plan.secondary).toBeNull();
  });

  test("review focus 1: legacy progress (sets 1-2 fully seen, low reps) -> keep(1) / move(2)", () => {
    const progress = emptyProgress();
    for (let i = 0; i < SETS[0].length + SETS[1].length; i += 1) startName(progress, i);
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.activeSet).toBe(1);
    expect(plan.paceLeft).toBe(3);
    expect(plan.primary).toEqual({ kind: "keep", setIndex: 1 });
    expect(plan.secondary).toEqual({ kind: "move", setIndex: 2 });
  });

  test("review focus 2: all 99 graduated, none due -> done, no secondary", () => {
    const progress = emptyProgress();
    for (const id of NAMES_OF_ALLAH_WORD_IDS) record(progress, id, { reps: 3 });
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.primary).toEqual({ kind: "done" });
    expect(plan.secondary).toBeNull();
    expect(plan.dueCount).toBe(0);
  });

  test("review focus 3: moved on (Set 3 has one started name) -> active Set 3 (index 2), Set 2 due names counted", () => {
    const progress = emptyProgress();
    fillSet(progress, 0, { reps: 3 });
    const set2 = idsOfSet(1);
    set2.forEach((id, i) => record(progress, id, { reps: 1, dueOffsetDays: i < 4 ? -1 : 1 }));
    record(progress, idsOfSet(2)[0], { firstSeenDay: TODAY });
    const plan = getNamesPlan(progress, { pace: 3, now: NOW });
    expect(plan.activeSet).toBe(2);
    expect(isSetReady(progress, 1)).toBe(false);
    expect(plan.dueCount).toBe(4);
    expect(plan.paceLeft).toBe(2);
    expect(plan.primary).toEqual({ kind: "continue", setIndex: 2 });
  });

  test("nudge: none before any name is started", () => {
    expect(getNamesNudge(emptyProgress(), { pace: 3, now: NOW })).toBeNull();
  });

  test("nudge: continue with the names left to meet in the set", () => {
    const progress = emptyProgress();
    idsOfSet(0).slice(0, 2).forEach((id) => record(progress, id, { reps: 1, lastCorrectDay: YESTERDAY }));
    expect(getNamesNudge(progress, { pace: 3, now: NOW })).toEqual({
      kind: "continue",
      setNumber: 1,
      newCount: 7,
    });
  });

  test("nudge: keep practising a fully introduced set that is not ready", () => {
    const progress = emptyProgress();
    fillSet(progress, 0, { reps: 1 });
    expect(getNamesNudge(progress, { pace: 3, now: NOW })).toEqual({ kind: "keep", setNumber: 1 });
  });

  test("nudge: review once today's pace is used, continue with a larger pace", () => {
    const progress = emptyProgress();
    idsOfSet(0).slice(0, 3).forEach((id) =>
      record(progress, id, { firstSeenDay: TODAY, dueOffsetDays: -1 }),
    );
    expect(getNamesNudge(progress, { pace: 3, now: NOW })).toEqual({ kind: "review", count: 3 });
    expect(getNamesNudge(progress, { pace: 5, now: NOW })).toMatchObject({ kind: "continue" });
  });

  test("nudge: none when done for today", () => {
    const progress = emptyProgress();
    idsOfSet(0).slice(0, 3).forEach((id) =>
      record(progress, id, { firstSeenDay: TODAY, lastCorrectDay: TODAY }),
    );
    expect(getNamesPlan(progress, { pace: 3, now: NOW }).primary).toEqual({ kind: "done" });
    expect(getNamesNudge(progress, { pace: 3, now: NOW })).toBeNull();
  });

  test("set progress counts learned, learning and new names", () => {
    const progress = emptyProgress();
    const set0 = idsOfSet(0);
    record(progress, set0[0], { reps: 3 });
    record(progress, set0[1], { reps: 2 });
    record(progress, set0[2], { reps: 1 });
    expect(getNameSetProgress(progress)[0]).toMatchObject({ learned: 1, learning: 2, unstarted: 6 });
  });
});

describe("Names of Allah pace setting", () => {
  function memoryStorage(initial?: string) {
    const store = new Map<string, string>();
    if (initial !== undefined) store.set(NAMES_PACE_STORAGE_KEY, initial);
    return {
      store,
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => void store.set(key, value),
    };
  }
  const blocked = {
    getItem: () => {
      throw new Error("blocked");
    },
    setItem: () => {
      throw new Error("blocked");
    },
  };

  test("choices are 3, 5 and 9 under a versioned key", () => {
    expect(NAMES_PACE_CHOICES).toEqual([3, 5, 9]);
    expect(NAMES_PACE_STORAGE_KEY).toBe("arabic-amar:names-pace:v1");
  });

  test("reads a stored choice, else 3", () => {
    expect(readNamesPace(memoryStorage("5"))).toBe(5);
    expect(readNamesPace(memoryStorage("9"))).toBe(9);
    expect(readNamesPace(memoryStorage())).toBe(3);
    expect(readNamesPace(memoryStorage("7"))).toBe(3);
    expect(readNamesPace(memoryStorage("five"))).toBe(3);
    expect(readNamesPace(blocked)).toBe(3);
  });

  test("writes a choice; blocked storage never throws", () => {
    const storage = memoryStorage();
    writeNamesPace(storage, 9);
    expect(storage.store.get(NAMES_PACE_STORAGE_KEY)).toBe("9");
    expect(readNamesPace(storage)).toBe(9);
    expect(() => writeNamesPace(blocked, 5)).not.toThrow();
  });
});

describe("Names of Allah routes and labels", () => {
  test("a Names practice URL carrying a one-shot mode or set is stale once the deck is built", () => {
    const q = (s: string) => new URLSearchParams(s);
    expect(isStaleNamesPracticeUrl(q("deck=names-of-allah&mode=move"))).toBe(true);
    expect(isStaleNamesPracticeUrl(q("deck=names-of-allah&mode=more"))).toBe(true);
    expect(isStaleNamesPracticeUrl(q("deck=names-of-allah&mode=continue"))).toBe(true);
    expect(isStaleNamesPracticeUrl(q("deck=names-of-allah&set=3"))).toBe(true);
    expect(isStaleNamesPracticeUrl(q("deck=names-of-allah&mode=bogus"))).toBe(true);
    expect(isStaleNamesPracticeUrl(q("deck=names-of-allah"))).toBe(false);
    expect(isStaleNamesPracticeUrl(q("deck=due&mode=move"))).toBe(false);
    expect(isStaleNamesPracticeUrl(q(""))).toBe(false);
  });

  test("mode param uses an allow-list", () => {
    for (const mode of ["continue", "keep", "move", "more", "tricky", "set"] as const) {
      expect(parseNamesSessionMode(mode)).toBe(mode);
    }
    expect(parseNamesSessionMode(null)).toBeUndefined();
    expect(parseNamesSessionMode("")).toBeUndefined();
    expect(parseNamesSessionMode("KEEP")).toBeUndefined();
    expect(parseNamesSessionMode("constructor")).toBeUndefined();
  });

  test("primary actions: labels and links", () => {
    expect(namesPrimaryAction({ kind: "continue", setIndex: 2 })).toEqual({
      label: "Continue · Set 3 of 11",
      mode: "continue",
      href: "/practice?deck=names-of-allah",
    });
    expect(namesPrimaryAction({ kind: "keep", setIndex: 1 })).toEqual({
      label: "Keep practising Set 2",
      mode: "keep",
      href: "/practice?deck=names-of-allah&mode=keep",
    });
    // The label promises what one session asks, not every reviewable name.
    expect(namesPrimaryAction({ kind: "review", count: 20, sessionCount: 4 })).toEqual({
      label: "Review 4 names",
      mode: "continue",
      href: "/practice?deck=names-of-allah&mode=continue",
    });
    expect(namesPrimaryAction({ kind: "review", count: 1, sessionCount: 1 }).label).toBe("Review 1 name");
    expect(namesPrimaryAction({ kind: "done" })).toEqual({ label: "Done for today", mode: null, href: null });
  });

  test("secondary actions: move on, learn more anyway", () => {
    expect(namesSecondaryAction({ kind: "move", setIndex: 2 })).toEqual({
      label: "Move on to Set 3",
      mode: "move",
      href: "/practice?deck=names-of-allah&mode=move",
    });
    expect(namesSecondaryAction({ kind: "more" })).toEqual({
      label: "Learn more names anyway",
      mode: "more",
      href: "/practice?deck=names-of-allah&mode=more",
    });
    expect(namesSecondaryAction(null)).toBeNull();
  });

  test("practice card summary follows the plan", () => {
    const base = {
      activeSet: 1,
      ready: false,
      paceLeft: 3,
      secondary: null,
      learningCount: 0,
      trickyCount: 0,
      dueCount: 0,
    };
    expect(namesPlanSummary({ ...base, primary: { kind: "continue", setIndex: 0 } }, { started: false, pace: 3 })).toBe(
      "Start with Set 1 · 3 new names a day",
    );
    expect(
      namesPlanSummary({ ...base, learningCount: 3, primary: { kind: "continue", setIndex: 2 } }, { started: true, pace: 3 }),
    ).toBe("Continue · Set 3 of 11 · 3 names still learning");
    expect(
      namesPlanSummary({ ...base, learningCount: 1, primary: { kind: "keep", setIndex: 1 } }, { started: true, pace: 3 }),
    ).toBe("Keep practising Set 2 · 1 name still learning");
    expect(namesPlanSummary({ ...base, primary: { kind: "review", count: 5, sessionCount: 5 } }, { started: true, pace: 3 })).toBe(
      "5 names to review",
    );
    // Matches the "Review N names" button: what one session asks, not the whole backlog.
    expect(namesPlanSummary({ ...base, primary: { kind: "review", count: 20, sessionCount: 8 } }, { started: true, pace: 3 })).toBe(
      "8 names to review",
    );
    expect(namesPlanSummary({ ...base, primary: { kind: "done" } }, { started: true, pace: 3 })).toBe(
      "Done for today · nothing to review",
    );
  });
});
