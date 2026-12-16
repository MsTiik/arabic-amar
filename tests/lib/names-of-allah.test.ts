import { describe, expect, test } from "vitest";

import { NAMES_OF_ALLAH } from "../../src/data/names-of-allah";
import {
  buildNamesOfAllahSessionDeck,
  getActiveSetIndex,
  getCurrentNameSetIndex,
  getDueNameIds,
  getNamesPlan,
  getNameState,
  isSetReady,
  isTrickyName,
  NAMES_OF_ALLAH_SET_COUNT,
  unitsIntroducedToday,
  getNamesNudge,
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
import type { Mastery, UserProgress } from "../../src/lib/types";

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
  test("counts familiar and mastered names as known", () => {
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

    expect(summarizeNamesOfAllahProgress(progress)).toEqual({
      total: 99,
      known: 2,
      mastered: 1,
      familiar: 1,
      learning: 1,
      new: 96,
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

  test("fresh learner starts at set 0 with nothing due", () => {
    const p = emptyProgress();
    expect(getCurrentNameSetIndex(p)).toBe(0);
    expect(getDueNameIds(p, NOW)).toEqual([]);
    expect(hasStartedNames(p)).toBe(false);
  });

  test("legacy progress resumes at the first set with an unstarted name", () => {
    const p = emptyProgress();
    for (let i = 0; i < 15; i += 1) startName(p, i, { mastery: i < 5 ? 3 : 1 });
    expect(hasStartedNames(p)).toBe(true);
    expect(getCurrentNameSetIndex(p)).toBe(1);
    const sets = getNameSetProgress(p);
    expect(sets[0]).toMatchObject({ index: 0, number: 1, started: 9, total: 9 });
    expect(sets[1]).toMatchObject({ index: 1, number: 2, started: 6, total: 9 });
    expect(sets[2].started).toBe(0);
  });

  test("a gap in an earlier set sends the learner back to it", () => {
    const p = emptyProgress();
    for (let i = 0; i < 15; i += 1) if (i !== 3) startName(p, i);
    expect(getCurrentNameSetIndex(p)).toBe(0);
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

  test("all 99 started → current set is null", () => {
    const p = emptyProgress();
    for (let i = 0; i < 99; i += 1) startName(p, i);
    expect(getCurrentNameSetIndex(p)).toBeNull();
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
  const SET0_IDS = NAMES_OF_ALLAH_WORD_IDS.slice(0, 9);

  test("fresh learner: 9 intro cards, then 9 multiple choice, then 1 match round of 9", () => {
    const deck = buildNamesOfAllahSessionDeck(emptyProgress(), { now: NOW });
    expect(deck).not.toBeNull();
    if (!deck) return;
    expect(deck.id).toBe("deck-names-of-allah");
    expect(deck.topicSlug).toBe(NAMES_OF_ALLAH_TOPIC_SLUG);
    expect(deck.title).toBe("Names of Allah · Set 1 of 11");
    expect(deck.setNumber).toBe(1);
    expect(deck.questions.map((q) => q.kind)).toEqual([
      ...Array(9).fill("flashcard"),
      ...Array(9).fill("multiple-choice-ar-to-en"),
      "match-pairs",
    ]);
    const intros = deck.questions.slice(0, 9);
    expect(intros.every((q) => q.intro === true && q.showAudio === false)).toBe(true);
    expect(intros.map((q) => q.wordId)).toEqual(SET0_IDS);
    expect(intros[0]).toMatchObject({
      promptArabic: NAMES_OF_ALLAH[0].arabic,
      promptHint: NAMES_OF_ALLAH[0].transliteration,
      prompt: NAMES_OF_ALLAH[0].shortMeaning,
      answerDetail: NAMES_OF_ALLAH[0].explanation,
      sourceLabel: nameOfAllahSourceLabel(NAMES_OF_ALLAH[0]),
    });
    const mc = deck.questions.slice(9, 18);
    expect(mc.every((q) => q.intro !== true)).toBe(true);
    expect(new Set(mc.map((q) => q.wordId))).toEqual(new Set(SET0_IDS));
    expect(deck.questions[18].pairs).toHaveLength(9);
    expect(new Set(deck.questions.map((q) => q.id)).size).toBe(deck.questions.length);
  });

  test("continue mixes due names into multiple choice, capped at 9", () => {
    const p = emptyProgress();
    for (let i = 0; i < 9; i += 1) startName(p, i, { dueOffsetDays: -1 - i });
    for (let i = 9; i < 12; i += 1) startName(p, i, { dueOffsetDays: -20 - i });
    // 12 due names (set 0 + three of set 1); set 1 is current with 6 unstarted.
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.setNumber).toBe(2);
    const intros = deck.questions.filter((q) => q.intro);
    expect(intros.map((q) => q.wordId)).toEqual(NAMES_OF_ALLAH_WORD_IDS.slice(12, 18));
    const mc = deck.questions.filter((q) => q.kind === "multiple-choice-ar-to-en");
    expect(mc).toHaveLength(6 + 9);
    const mcIds = new Set(mc.map((q) => q.wordId));
    for (const id of NAMES_OF_ALLAH_WORD_IDS.slice(12, 18)) expect(mcIds.has(id)).toBe(true);
    const match = deck.questions.filter((q) => q.kind === "match-pairs");
    expect(match).toHaveLength(1);
    expect(match[0].pairs).toHaveLength(9);
  });

  test("12 due names with a fully new set: 9 new + 9 due", () => {
    const p = emptyProgress();
    for (let i = 0; i < 9; i += 1) startName(p, i, { dueOffsetDays: -1 - i });
    for (let i = 18; i < 21; i += 1) startName(p, i, { dueOffsetDays: -2 });
    // set 1 (names 10–18) is untouched and current; 12 names are due.
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.setNumber).toBe(2);
    const mc = deck.questions.filter((q) => q.kind === "multiple-choice-ar-to-en");
    expect(mc).toHaveLength(9 + 9);
  });

  test("explicit setIndex practises the whole set", () => {
    const p = emptyProgress();
    for (let i = 0; i < 9; i += 1) startName(p, i);
    const deck = buildNamesOfAllahSessionDeck(p, { setIndex: 0, now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.setNumber).toBe(1);
    expect(deck.questions.filter((q) => q.intro)).toHaveLength(0);
    const mc = deck.questions.filter((q) => q.kind === "multiple-choice-ar-to-en");
    expect(new Set(mc.map((q) => q.wordId))).toEqual(new Set(SET0_IDS));
    expect(mc).toHaveLength(9);
  });

  test("returns null when nothing is new and nothing is due", () => {
    const p = emptyProgress();
    for (let i = 0; i < 99; i += 1) startName(p, i, { dueOffsetDays: 3 });
    expect(buildNamesOfAllahSessionDeck(p, { now: NOW })).toBeNull();
  });

  test("review-only when all started and some due", () => {
    const p = emptyProgress();
    for (let i = 0; i < 99; i += 1) startName(p, i, { dueOffsetDays: i < 4 ? -1 : 3 });
    const deck = buildNamesOfAllahSessionDeck(p, { now: NOW });
    if (!deck) throw new Error("expected a deck");
    expect(deck.setNumber).toBe(0);
    expect(deck.title).toBe("Names of Allah · Review");
    expect(deck.questions.filter((q) => q.intro)).toHaveLength(0);
    expect(deck.questions.filter((q) => q.kind === "multiple-choice-ar-to-en")).toHaveLength(4);
    const match = deck.questions.filter((q) => q.kind === "match-pairs");
    expect(match).toHaveLength(1);
    expect(match[0].pairs).toHaveLength(4);
  });

  test("every question for a name uses the names-of-allah__ word id", () => {
    const deck = buildNamesOfAllahSessionDeck(emptyProgress(), { now: NOW });
    if (!deck) throw new Error("expected a deck");
    for (const q of deck.questions) {
      if (q.wordId) expect(q.wordId.startsWith("names-of-allah__")).toBe(true);
      for (const pair of q.pairs ?? []) expect(pair.id.startsWith("pair-names-of-allah__")).toBe(true);
    }
  });
});

describe("Names of Allah end-screen nudge", () => {
  test("no nudge before any name is started", () => {
    expect(getNamesNudge(emptyProgress(), NOW)).toBeNull();
  });

  test("due nudge counts due names", () => {
    const p = emptyProgress();
    startName(p, 0, { dueOffsetDays: -1 });
    startName(p, 1, { dueOffsetDays: -2 });
    startName(p, 2, { dueOffsetDays: 2 });
    expect(getNamesNudge(p, NOW)).toEqual({ kind: "due", dueCount: 2 });
  });

  test("continue nudge when nothing due", () => {
    const p = emptyProgress();
    for (let i = 0; i < 12; i += 1) startName(p, i, { dueOffsetDays: 2 });
    expect(getNamesNudge(p, NOW)).toEqual({ kind: "continue", setNumber: 2, newCount: 6 });
  });

  test("null when all started and nothing due", () => {
    const p = emptyProgress();
    for (let i = 0; i < 99; i += 1) startName(p, i, { dueOffsetDays: 2 });
    expect(getNamesNudge(p, NOW)).toBeNull();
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

  test("getActiveSetIndex: highest set with a started name, else 0", () => {
    const progress = emptyProgress();
    expect(getActiveSetIndex(progress)).toBe(0);
    fillSet(progress, 0);
    record(progress, idsOfSet(3)[0]);
    expect(getActiveSetIndex(progress)).toBe(3);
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
    expect(plan.primary).toEqual({ kind: "review", count: 2 });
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
    expect(plan.primary).toEqual({ kind: "review", count: 1 });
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

  test("review focus 3: moved on (set 3 has one started name) -> active is set 3, set 2 due names counted", () => {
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
});
