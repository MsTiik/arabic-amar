import { NAMES_OF_ALLAH, type NameOfAllah } from "@/data/names-of-allah";
import { foldForSearch } from "@/lib/diacritics";
import { makeMultipleChoiceDeck, shuffle } from "@/lib/exercises";
import { LEARNING_REPS_TO_GRADUATE, learningRepsOf, localDateIso } from "@/lib/srs";
import type { ExerciseDeck, ExerciseQuestion, UserProgress, VocabEntry } from "@/lib/types";

export const NAMES_OF_ALLAH_TOPIC_SLUG = "names-of-allah";
export const NAMES_OF_ALLAH_LESSON_ID = "names-of-allah";

export function nameOfAllahWordId(name: Pick<NameOfAllah, "id">): string {
  return `names-of-allah__${name.id}`;
}

export function nameOfAllahSourceLabel(name: NameOfAllah): string {
  return name.sources.map((source) => source.reference).join("; ");
}

export const NAMES_OF_ALLAH_WORD_IDS = NAMES_OF_ALLAH.map(nameOfAllahWordId);

export const NAMES_OF_ALLAH_VOCAB: VocabEntry[] = NAMES_OF_ALLAH.map((name) => ({
  id: nameOfAllahWordId(name),
  arabic: name.arabic,
  arabicFolded: foldForSearch(name.arabic),
  pronunciation: name.transliteration,
  english: name.shortMeaning,
  category: "Names of Allah",
  subCategory: "Divine names",
  isExtra: false,
  topicSlugs: [NAMES_OF_ALLAH_TOPIC_SLUG],
  lessonId: NAMES_OF_ALLAH_LESSON_ID,
}));

export const NAMES_OF_ALLAH_SET_SIZE = 9;
export const NAMES_OF_ALLAH_SET_COUNT = Math.ceil(
  NAMES_OF_ALLAH.length / NAMES_OF_ALLAH_SET_SIZE,
);

/** Names taught together as one unit: contrasting names that only make sense side by side. */
export const NAME_PAIRS: readonly [string, string][] = [
  ["al-qabid", "al-basit"],
  ["al-khafid", "ar-rafi"],
  ["al-muizz", "al-mudhill"],
  ["al-muntaqim", "al-afuw"],
  ["ad-darr", "an-nafi"],
];

export interface NameUnit {
  /** The name id, or `pair__<a>__<b>` for a pair. */
  id: string;
  names: NameOfAllah[];
  wordIds: string[];
}

function makeUnit(id: string, names: NameOfAllah[]): NameUnit {
  return { id, names, wordIds: names.map(nameOfAllahWordId) };
}

const NAME_UNITS: NameUnit[] = (() => {
  const partnerOf = new Map(NAME_PAIRS.map(([a, b]) => [a, b]));
  const second = new Set(NAME_PAIRS.map(([, b]) => b));
  const units: NameUnit[] = [];
  for (let i = 0; i < NAMES_OF_ALLAH.length; i += 1) {
    const name = NAMES_OF_ALLAH[i];
    if (second.has(name.id)) continue;
    const partnerId = partnerOf.get(name.id);
    if (partnerId) {
      const partner = NAMES_OF_ALLAH.find((n) => n.id === partnerId);
      if (!partner) throw new Error(`Unknown paired name: ${partnerId}`);
      units.push(makeUnit(`pair__${name.id}__${partnerId}`, [name, partner]));
    } else {
      units.push(makeUnit(name.id, [name]));
    }
  }
  return units;
})();

const UNIT_BY_WORD_ID = new Map(
  NAME_UNITS.flatMap((unit) => unit.wordIds.map((id) => [id, unit] as const)),
);

/**
 * A unit is new until every name in it has a record. A half-started pair
 * (possible for learners from before pairs, when old set boundaries split
 * al-Muntaqim / al-ʿAfuww) is still new: it gets its intro card and is not
 * reviewed until then.
 */
function isUnitNew(progress: UserProgress, unit: NameUnit): boolean {
  return unit.wordIds.some((id) => !progress.words[id]);
}

/** Started, and not part of a unit that is still waiting to be introduced. */
function isReviewableName(progress: UserProgress, wordId: string): boolean {
  const unit = UNIT_BY_WORD_ID.get(wordId);
  return Boolean(progress.words[wordId]) && !(unit && isUnitNew(progress, unit));
}

/** Study units in list order: 94 (single names plus the five pairs). */
export function getNameUnits(): NameUnit[] {
  return NAME_UNITS;
}

/**
 * Chunk names in 9s, but a boundary that would split a pair moves one name
 * later so the pair stays together.
 */
const NAME_SETS: NameOfAllah[][] = (() => {
  const partner = new Map<string, string>();
  for (const [a, b] of NAME_PAIRS) {
    partner.set(a, b);
    partner.set(b, a);
  }
  const sets: NameOfAllah[][] = [];
  let start = 0;
  let target = NAMES_OF_ALLAH_SET_SIZE;
  while (start < NAMES_OF_ALLAH.length) {
    let end = Math.min(target, NAMES_OF_ALLAH.length);
    if (
      end < NAMES_OF_ALLAH.length &&
      partner.get(NAMES_OF_ALLAH[end - 1].id) === NAMES_OF_ALLAH[end].id
    ) {
      end += 1;
    }
    sets.push(NAMES_OF_ALLAH.slice(start, end));
    start = end;
    target += NAMES_OF_ALLAH_SET_SIZE;
  }
  return sets;
})();

/** The 99 names in list order, split into 11 numbered sets (about 9 each, pairs kept whole). */
export function getNamesOfAllahSets(): NameOfAllah[][] {
  return NAME_SETS;
}

/** The study units of one set, in order. */
export function getSetUnits(setIndex: number): NameUnit[] {
  const ids = new Set((NAME_SETS[setIndex] ?? []).map((name) => name.id));
  return NAME_UNITS.filter((unit) => unit.names.every((name) => ids.has(name.id)));
}

const SET_INDEX_BY_NAME_ID = new Map<string, number>(
  NAME_SETS.flatMap((names, index) => names.map((name) => [name.id, index] as const)),
);

/** 0-based set index for a name id, or -1 if the id is unknown. */
export function setIndexForNameId(nameId: string): number {
  return SET_INDEX_BY_NAME_ID.get(nameId) ?? -1;
}

/** A name is "started" once it has any progress record. */
function isNameStarted(progress: UserProgress, name: NameOfAllah): boolean {
  return Boolean(progress.words[nameOfAllahWordId(name)]);
}

export interface NameSetProgress {
  index: number;
  /** 1-based set number, as shown to learners ("Set N of 11"). */
  number: number;
  names: NameOfAllah[];
  started: number;
  /** Names at mastery 2 or above. */
  known: number;
  /** Graduated names. */
  learned: number;
  /** Started, not yet graduated. */
  learning: number;
  /** Not started. */
  unstarted: number;
  total: number;
}

export function getNameSetProgress(progress: UserProgress): NameSetProgress[] {
  return NAME_SETS.map((names, index) => {
    let started = 0;
    let known = 0;
    let learned = 0;
    for (const name of names) {
      const record = progress.words[nameOfAllahWordId(name)];
      if (!record) continue;
      started += 1;
      if (record.mastery >= 2) known += 1;
      if (learningRepsOf(record) >= LEARNING_REPS_TO_GRADUATE) learned += 1;
    }
    return {
      index,
      number: index + 1,
      names,
      started,
      known,
      learned,
      learning: started - learned,
      unstarted: names.length - started,
      total: names.length,
    };
  });
}

/** Word ids of started names whose review is due, most overdue first. */
export function getDueNameIds(progress: UserProgress, now: Date = new Date()): string[] {
  const nowMs = now.getTime();
  const due: { id: string; dueMs: number }[] = [];
  for (const id of NAMES_OF_ALLAH_WORD_IDS) {
    const record = progress.words[id];
    if (!record) continue;
    const dueMs = Date.parse(record.nextDue);
    if (Number.isNaN(dueMs) || dueMs <= nowMs) {
      due.push({ id, dueMs: Number.isNaN(dueMs) ? -Infinity : dueMs });
    }
  }
  return due.sort((a, b) => a.dueMs - b.dueMs).map((entry) => entry.id);
}

export function hasStartedNames(progress: UserProgress): boolean {
  return NAMES_OF_ALLAH_WORD_IDS.some((id) => Boolean(progress.words[id]));
}

export type NameState = "new" | "learning" | "solid" | "learned";

/** new = no record; learning = < 2 correct days; solid = 2; learned = graduated. */
export function getNameState(progress: UserProgress, wordId: string): NameState {
  const record = progress.words[wordId];
  if (!record) return "new";
  const reps = learningRepsOf(record);
  if (reps >= LEARNING_REPS_TO_GRADUATE) return "learned";
  return reps >= 2 ? "solid" : "learning";
}

/** Started, not graduated, and missed 3+ times. */
export function isTrickyName(progress: UserProgress, wordId: string): boolean {
  const record = progress.words[wordId];
  if (!record) return false;
  if (learningRepsOf(record) >= LEARNING_REPS_TO_GRADUATE) return false;
  return record.attempts - record.correct >= 3;
}

/**
 * The set the learner is working through, in list order: the first set that
 * still has a new name. While nothing in that set is started yet, the set
 * before it (fully introduced) stays active, so the learner gets the keep
 * practising / move on choice. Names started out of order in a later set
 * (its "Practise this set" link) do not move it. Everything introduced: the
 * last set.
 */
export function getActiveSetIndex(progress: UserProgress): number {
  const first = NAME_SETS.findIndex((names) =>
    names.some((name) => !isNameStarted(progress, name)),
  );
  if (first === -1) return NAME_SETS.length - 1;
  if (first > 0 && !NAME_SETS[first].some((name) => isNameStarted(progress, name))) {
    return first - 1;
  }
  return first;
}

/** Solid-or-learned names a set needs before moving on is suggested. */
export const NAMES_SET_READY_SOLID = 7;

/** Every name introduced and at least 7 of them solid or learned. */
export function isSetReady(progress: UserProgress, setIndex: number): boolean {
  const names = NAME_SETS[setIndex] ?? [];
  if (names.length === 0) return false;
  let solid = 0;
  for (const name of names) {
    const state = getNameState(progress, nameOfAllahWordId(name));
    if (state === "new") return false;
    if (state !== "learning") solid += 1;
  }
  return solid >= NAMES_SET_READY_SOLID;
}

/** Units (a pair counts once) with any name first seen on `today` (YYYY-MM-DD). */
export function unitsIntroducedToday(progress: UserProgress, today: string): number {
  return NAME_UNITS.filter((unit) =>
    unit.wordIds.some((id) => progress.words[id]?.firstSeenDay === today),
  ).length;
}

/** Started, not graduated, and not answered correctly on `today` (YYYY-MM-DD). */
function isStillLearningToday(progress: UserProgress, wordId: string, today: string): boolean {
  const record = progress.words[wordId];
  return (
    record !== undefined &&
    learningRepsOf(record) < LEARNING_REPS_TO_GRADUATE &&
    record.lastCorrectDay !== today
  );
}

export type NamesPrimary =
  | { kind: "continue"; setIndex: number }
  | { kind: "keep"; setIndex: number }
  /**
   * `count`: every reviewable name now (due started names plus the active
   * set's still-learning names not correct today). `sessionCount`: the names
   * one review session actually asks (due/learning caps applied, a pair is
   * two names) — what the "Review N names" button promises.
   */
  | { kind: "review"; count: number; sessionCount: number }
  | { kind: "done" };

export interface NamesPlan {
  activeSet: number;
  ready: boolean;
  paceLeft: number;
  primary: NamesPrimary;
  secondary: { kind: "move"; setIndex: number } | { kind: "more" } | null;
  /** Still-learning names of the active set not answered correctly today. */
  learningCount: number;
  /** Tricky names across all sets. */
  trickyCount: number;
  /** Started names (any set) whose review is due. */
  dueCount: number;
}

/**
 * What the Names practice should offer now: the primary button (continue,
 * keep practising, review, done) and the optional second choice (move on,
 * learn more anyway). See the pacing design spec's state table.
 */
export function getNamesPlan(
  progress: UserProgress,
  opts: { pace: number; now?: Date },
): NamesPlan {
  const now = opts.now ?? new Date();
  const today = localDateIso(now);
  const activeSet = getActiveSetIndex(progress);
  const ready = isSetReady(progress, activeSet);
  const paceLeft = Math.max(0, opts.pace - unitsIntroducedToday(progress, today));
  const isLastSet = activeSet >= NAMES_OF_ALLAH_SET_COUNT - 1;
  const activeIds = NAME_SETS[activeSet].map(nameOfAllahWordId);
  const activeHasNew = activeIds.some((id) => !progress.words[id]);

  const dueIds = getDueNameIds(progress, now).filter((id) => isReviewableName(progress, id));
  const learningIds = activeIds.filter(
    (id) => isReviewableName(progress, id) && isStillLearningToday(progress, id, today),
  );
  const reviewable = new Set([...dueIds, ...learningIds]).size;
  const trickyCount = NAMES_OF_ALLAH_WORD_IDS.filter(
    (id) => isReviewableName(progress, id) && isTrickyName(progress, id),
  ).length;
  const anyNew = NAMES_OF_ALLAH_WORD_IDS.some((id) => !progress.words[id]);

  let primary: NamesPrimary;
  let secondary: NamesPlan["secondary"] = null;
  if (activeHasNew && paceLeft > 0) {
    primary = { kind: "continue", setIndex: activeSet };
  } else if (!activeHasNew && !ready && !isLastSet) {
    // `reviewable` is exactly what a keep session would ask (due names plus
    // the active set's still-learning names not yet correct today): with
    // nothing to ask, keep would be an empty session, so it is done for today.
    primary = reviewable > 0 ? { kind: "keep", setIndex: activeSet } : { kind: "done" };
    secondary = { kind: "move", setIndex: activeSet + 1 };
  } else if (!activeHasNew && ready && paceLeft > 0 && !isLastSet) {
    primary = { kind: "continue", setIndex: activeSet + 1 };
  } else {
    if (reviewable > 0) {
      const { due, learning } = reviewUnitsFor(progress, now, activeSet);
      const asked = [...due, ...learning].reduce((sum, unit) => sum + unit.wordIds.length, 0);
      primary = { kind: "review", count: reviewable, sessionCount: Math.min(reviewable, asked) };
    } else {
      primary = { kind: "done" };
    }
    secondary = anyNew ? { kind: "more" } : null;
  }

  return {
    activeSet,
    ready,
    paceLeft,
    primary,
    secondary,
    learningCount: learningIds.length,
    trickyCount,
    dueCount: dueIds.length,
  };
}

export type NamesSessionMode = "continue" | "keep" | "move" | "more" | "tricky" | "set";

/** New units (a pair counts once) introduced per day unless the learner picks another pace. */
export const NAMES_DEFAULT_PACE = 3;
const SESSION_MAX_DUE = 8;
const SESSION_MAX_LEARNING = 6;
const SESSION_MAX_TRICKY = 12;

/**
 * The review part of a continue/keep/move/more session: due started units
 * (most overdue first, up to 8) and the active set's still-learning units not
 * yet correct today (up to 6). Shared with the plan so the "Review N names"
 * label matches what the session asks.
 */
function reviewUnitsFor(
  progress: UserProgress,
  now: Date,
  activeSet: number,
): { due: NameUnit[]; learning: NameUnit[] } {
  const today = localDateIso(now);
  const due = unitsOf(getDueNameIds(progress, now))
    .filter((unit) => !isUnitNew(progress, unit))
    .slice(0, SESSION_MAX_DUE);
  const dueIds = new Set(due.map((unit) => unit.id));
  const learning = getSetUnits(activeSet)
    .filter(
      (unit) =>
        !dueIds.has(unit.id) &&
        !isUnitNew(progress, unit) &&
        unit.wordIds.some((id) => isStillLearningToday(progress, id, today)),
    )
    .slice(0, SESSION_MAX_LEARNING);
  return { due, learning };
}
const MATCH_MIN_UNITS = 3;
const MATCH_MAX_TILES = 6;

const NAMES_DECK_ID = "deck-names-of-allah";
const VOCAB_BY_ID = new Map(NAMES_OF_ALLAH_VOCAB.map((entry) => [entry.id, entry]));
const DAY_MS = 24 * 60 * 60 * 1000;
const PAIR_UNITS = NAME_UNITS.filter((unit) => unit.names.length > 1);

const unitArabic = (unit: NameUnit) => unit.names.map((name) => name.arabic).join(" ");
const unitMeaning = (unit: NameUnit) => unit.names.map((name) => name.shortMeaning).join(", ");
const unitTransliteration = (unit: NameUnit) =>
  unit.names.map((name) => name.transliteration).join(", ");

/** The units of `wordIds`, each once, in first-seen order. */
function unitsOf(wordIds: string[]): NameUnit[] {
  const units = new Set<NameUnit>();
  for (const id of wordIds) {
    const unit = UNIT_BY_WORD_ID.get(id);
    if (unit) units.add(unit);
  }
  return [...units];
}

function introCard(unit: NameUnit): ExerciseQuestion {
  if (unit.names.length === 1) {
    const [name] = unit.names;
    return {
      id: `${nameOfAllahWordId(name)}__intro`,
      kind: "flashcard",
      intro: true,
      wordId: nameOfAllahWordId(name),
      prompt: name.shortMeaning,
      promptArabic: name.arabic,
      promptHint: name.transliteration,
      answerDetail: name.explanation,
      sourceLabel: nameOfAllahSourceLabel(name),
      showAudio: false,
    };
  }
  const references = new Set(unit.names.flatMap((name) => name.sources.map((s) => s.reference)));
  return {
    id: `${unit.id}__intro`,
    kind: "flashcard",
    intro: true,
    wordIds: unit.wordIds,
    prompt: unitMeaning(unit),
    promptArabic: unitArabic(unit),
    promptHint: unitTransliteration(unit),
    answerDetail: unit.names.map((name) => name.explanation).join(" "),
    sourceLabel: [...references].join("; "),
    showAudio: false,
  };
}

/** A pair is asked as one question: both names, their joined meaning among 3 other pairs'. */
function pairRecallQuestion(unit: NameUnit, seed: number): ExerciseQuestion {
  const others = shuffle(
    PAIR_UNITS.filter((other) => other.id !== unit.id),
    seed,
  ).slice(0, 3);
  const options = shuffle([unit, ...others], seed + 7).map((option) => ({
    id: `opt-${option.id}`,
    text: unitMeaning(option),
    isArabic: false,
  }));
  return {
    id: `${unit.id}__mc_ar-to-en`,
    kind: "multiple-choice-ar-to-en",
    wordIds: unit.wordIds,
    prompt: "What do these names mean?",
    promptArabic: unitArabic(unit),
    promptHint: unitTransliteration(unit),
    options,
    correctAnswerId: `opt-${unit.id}`,
  };
}

/** One recall question per unit, in unit order. */
function recallQuestions(units: NameUnit[], seed: number): ExerciseQuestion[] {
  const singles = units.filter((unit) => unit.names.length === 1).map((unit) => unit.wordIds[0]);
  const singleQuestions = new Map(
    makeMultipleChoiceDeck(
      singles.map((id) => VOCAB_BY_ID.get(id)!),
      NAMES_OF_ALLAH_VOCAB,
      "ar-to-en",
      { id: NAMES_DECK_ID, title: "" },
      seed,
    ).questions.map((question) => [question.wordId!, question]),
  );
  return units.map((unit) =>
    unit.names.length === 1 ? singleQuestions.get(unit.wordIds[0])! : pairRecallQuestion(unit, seed),
  );
}

function matchQuestion(units: NameUnit[]): ExerciseQuestion {
  return {
    id: `${NAMES_DECK_ID}__match_0`,
    kind: "match-pairs",
    prompt: "Match each name with its meaning.",
    pairs: units.slice(0, MATCH_MAX_TILES).map((unit) => ({
      id: `pair-${unit.names.length === 1 ? unit.wordIds[0] : unit.id}`,
      leftText: unitArabic(unit),
      leftIsArabic: true,
      leftTranslit: unitTransliteration(unit),
      rightText: unitMeaning(unit),
    })),
  };
}

/**
 * One Names of Allah session, built by mode (see the pacing design spec):
 * intro cards for new units first, then due reviews (most overdue first, up
 * to 8) and still-learning names of the active set not yet correct today (up
 * to 6), then the new units' recall questions (shuffled) so reviews sit
 * between meeting a name and recalling it, then a short match round when the
 * session has 3+ units. A pair is one unit and one question.
 *
 * - continue: up to today's pace left, from the active set (or the next one
 *   once the active set is ready).
 * - keep: no new units. move: `pace` new units from the next set.
 * - more: `pace` new units from the first set with new names.
 *
 * Titled "Set N of 11" by the set it introduces from (keep: its set; set:
 * that set); a continue/move/more session that introduces nothing is
 * titled "Review" with setNumber 0.
 * - tricky: only tricky units (up to 12) as recall questions; no match round.
 * - set: practise one set — its started names plus new units up to today's
 *   pace left (a set with nothing started yet: up to `pace` new units).
 *
 * `setIndex` without `mode` means "set"; neither means "continue".
 * Returns null when there is nothing to ask.
 */
export function buildNamesOfAllahSessionDeck(
  progress: UserProgress,
  opts: { mode?: NamesSessionMode; setIndex?: number; pace?: number; now?: Date } = {},
): ExerciseDeck | null {
  const now = opts.now ?? new Date();
  const pace = opts.pace ?? NAMES_DEFAULT_PACE;
  const seed = Math.floor(now.getTime() / DAY_MS);
  const validSetIndex =
    opts.setIndex !== undefined &&
    Number.isInteger(opts.setIndex) &&
    opts.setIndex >= 0 &&
    opts.setIndex < NAMES_OF_ALLAH_SET_COUNT;
  let mode: NamesSessionMode = opts.mode ?? (opts.setIndex !== undefined ? "set" : "continue");
  if (mode === "set" && !validSetIndex) mode = "continue";

  const plan = getNamesPlan(progress, { pace, now });
  const active = plan.activeSet;
  const newUnitsOf = (setIndex: number) =>
    getSetUnits(setIndex).filter((unit) => isUnitNew(progress, unit));
  const setTitle = (setIndex: number) =>
    `Names of Allah · Set ${setIndex + 1} of ${NAMES_OF_ALLAH_SET_COUNT}`;

  let due: NameUnit[] = [];
  let learning: NameUnit[] = [];
  let fresh: NameUnit[] = [];
  let setNumber = 0;
  let title = "Names of Allah · Review";

  if (mode === "tricky") {
    learning = NAME_UNITS.filter(
      (unit) =>
        !isUnitNew(progress, unit) && unit.wordIds.some((id) => isTrickyName(progress, id)),
    ).slice(0, SESSION_MAX_TRICKY);
    title = "Names of Allah · Tricky names";
  } else if (mode === "set") {
    const setIndex = opts.setIndex!;
    const setUnits = getSetUnits(setIndex);
    const inSet = new Set(setUnits.map((unit) => unit.id));
    due = unitsOf(getDueNameIds(progress, now))
      .filter((unit) => !inSet.has(unit.id) && !isUnitNew(progress, unit))
      .slice(0, SESSION_MAX_DUE);
    learning = setUnits.filter((unit) => !isUnitNew(progress, unit));
    // With started names to practise, new ones only come from today's pace
    // left (going past it is "Learn more names anyway"). A set with nothing
    // to practise yet opens with a pace's worth, so the link is never empty.
    fresh = newUnitsOf(setIndex).slice(0, learning.length > 0 ? plan.paceLeft : pace);
    setNumber = setIndex + 1;
    title = setTitle(setIndex);
  } else {
    ({ due, learning } = reviewUnitsFor(progress, now, active));

    let target = active;
    if (mode === "continue") {
      fresh = newUnitsOf(active);
      if (fresh.length === 0 && plan.ready && active + 1 < NAMES_OF_ALLAH_SET_COUNT) {
        target = active + 1;
        fresh = newUnitsOf(target);
      }
      fresh = fresh.slice(0, plan.paceLeft);
    } else if (mode === "move") {
      if (active + 1 < NAMES_OF_ALLAH_SET_COUNT) target = active + 1;
      fresh = target === active ? [] : newUnitsOf(target).slice(0, pace);
    } else if (mode === "more") {
      const first = NAME_SETS.findIndex((_, index) => newUnitsOf(index).length > 0);
      if (first >= 0) {
        target = first;
        fresh = newUnitsOf(first).slice(0, pace);
      }
    }
    // Keep practising is about its set; otherwise a session is titled by the
    // set it introduces from, and one that introduces nothing is a review.
    if (mode === "keep" || fresh.length > 0) {
      setNumber = target + 1;
      title = setTitle(target);
    }
  }

  const reviews = [...due, ...learning];
  if (reviews.length === 0 && fresh.length === 0) return null;

  const sessionUnits = [...fresh, ...learning, ...due];
  return {
    id: NAMES_DECK_ID,
    title,
    topicSlug: NAMES_OF_ALLAH_TOPIC_SLUG,
    setNumber,
    requeueMisses: true,
    questions: [
      ...fresh.map(introCard),
      ...recallQuestions(reviews, seed),
      ...shuffle(recallQuestions(fresh, seed), seed),
      // Tricky sessions are recall questions only.
      ...(mode !== "tricky" && sessionUnits.length >= MATCH_MIN_UNITS
        ? [matchQuestion(sessionUnits)]
        : []),
    ],
  };
}

/**
 * Totals for the Names page and the practice card, using the same states as
 * the set rows: learned (correct on 3 separate days), learning (started, not
 * yet learned), tricky (a subset of learning: missed 3+ times), new.
 */
export function summarizeNamesOfAllahProgress(progress: UserProgress): {
  total: number;
  learned: number;
  learning: number;
  tricky: number;
  new: number;
} {
  let learned = 0;
  let learning = 0;
  let tricky = 0;
  for (const id of NAMES_OF_ALLAH_WORD_IDS) {
    const state = getNameState(progress, id);
    if (state === "new") continue;
    if (state === "learned") learned += 1;
    else learning += 1;
    if (isTrickyName(progress, id)) tricky += 1;
  }
  const total = NAMES_OF_ALLAH_WORD_IDS.length;
  return { total, learned, learning, tricky, new: total - learned - learning };
}

export type NamesNudge =
  | { kind: "continue"; setNumber: number; newCount: number }
  | { kind: "keep"; setNumber: number }
  | { kind: "review"; count: number };

/**
 * The gentle "come back to the Names" card for the end of a main session,
 * following the learner plan's primary button (nothing when done for today).
 * Only for learners who have started at least one name: it must never push
 * the collection on anyone who hasn't chosen it.
 */
export function getNamesNudge(
  progress: UserProgress,
  opts: { pace?: number; now?: Date } = {},
): NamesNudge | null {
  if (!hasStartedNames(progress)) return null;
  const { primary } = getNamesPlan(progress, {
    pace: opts.pace ?? NAMES_DEFAULT_PACE,
    now: opts.now,
  });
  switch (primary.kind) {
    case "continue":
      return {
        kind: "continue",
        setNumber: primary.setIndex + 1,
        newCount: NAME_SETS[primary.setIndex].filter((name) => !isNameStarted(progress, name))
          .length,
      };
    case "keep":
      return { kind: "keep", setNumber: primary.setIndex + 1 };
    case "review":
      return { kind: "review", count: primary.sessionCount };
    case "done":
      return null;
  }
}

export const NAMES_NUDGE_STORAGE_KEY = "arabic-amar:names-nudge-shown:v1";

/** True unless the nudge was already shown on this device today (YYYY-MM-DD). */
export function shouldShowNamesNudge(
  storage: Pick<Storage, "getItem">,
  today: string,
): boolean {
  try {
    return storage.getItem(NAMES_NUDGE_STORAGE_KEY) !== today;
  } catch {
    return true;
  }
}

export function markNamesNudgeShown(
  storage: Pick<Storage, "setItem">,
  today: string,
): void {
  try {
    storage.setItem(NAMES_NUDGE_STORAGE_KEY, today);
  } catch {
    // Storage blocked (private mode, quota): the nudge may show again today.
  }
}

export const NAMES_PACE_STORAGE_KEY = "arabic-amar:names-pace:v1";
/** New names per day the learner can pick; 3 is the default and recommended. */
export const NAMES_PACE_CHOICES = [3, 5, 9] as const;

/** The stored pace, or 3 when unset, invalid or storage is blocked. */
export function readNamesPace(storage: Pick<Storage, "getItem">): number {
  try {
    const value = Number(storage.getItem(NAMES_PACE_STORAGE_KEY));
    return (NAMES_PACE_CHOICES as readonly number[]).includes(value) ? value : NAMES_DEFAULT_PACE;
  } catch {
    return NAMES_DEFAULT_PACE;
  }
}

export function writeNamesPace(storage: Pick<Storage, "setItem">, pace: number): void {
  try {
    storage.setItem(NAMES_PACE_STORAGE_KEY, String(pace));
  } catch {
    // Storage blocked: the choice lasts until the page is reloaded.
  }
}

const NAMES_SESSION_MODES: readonly NamesSessionMode[] = [
  "continue",
  "keep",
  "move",
  "more",
  "tricky",
  "set",
];

/** `?mode=` for the Names practice deck; unknown or missing → undefined (the default session). */
export function parseNamesSessionMode(raw: string | null): NamesSessionMode | undefined {
  return NAMES_SESSION_MODES.find((mode) => mode === raw);
}

/** The practice route for a Names session; no mode is the default (continue) session. */
export function namesSessionHref(mode?: NamesSessionMode): string {
  return mode ? `/practice?deck=names-of-allah&mode=${mode}` : "/practice?deck=names-of-allah";
}

/**
 * True when a Names practice URL still carries a one-shot choice (`mode` or
 * `set`). Once that session's deck is built the page swaps the URL for the
 * plain `namesSessionHref()`, so a reload, back or restored tab opens the
 * idempotent Continue session instead of starting another move/more batch.
 */
export function isStaleNamesPracticeUrl(params: Pick<URLSearchParams, "get" | "has">): boolean {
  return params.get("deck") === "names-of-allah" && (params.has("mode") || params.has("set"));
}

const namesCount = (count: number, noun = "name") => `${count} ${noun}${count === 1 ? "" : "s"}`;

/**
 * A Names button: the session it opens (`mode`, null for a plain state with
 * nothing to open) and the matching practice link.
 */
export interface NamesAction {
  label: string;
  mode: NamesSessionMode | null;
  href: string | null;
}

export function namesPrimaryAction(primary: NamesPrimary): NamesAction {
  switch (primary.kind) {
    case "continue":
      return {
        label: `Continue · Set ${primary.setIndex + 1} of ${NAMES_OF_ALLAH_SET_COUNT}`,
        mode: "continue",
        href: namesSessionHref(),
      };
    case "keep":
      return {
        label: `Keep practising Set ${primary.setIndex + 1}`,
        mode: "keep",
        href: namesSessionHref("keep"),
      };
    case "review":
      // Continue with today's pace used is the review-only session.
      return {
        label: `Review ${namesCount(primary.sessionCount)}`,
        mode: "continue",
        href: namesSessionHref("continue"),
      };
    case "done":
      return { label: "Done for today", mode: null, href: null };
  }
}

export function namesSecondaryAction(secondary: NamesPlan["secondary"]): NamesAction | null {
  if (!secondary) return null;
  return secondary.kind === "move"
    ? {
        label: `Move on to Set ${secondary.setIndex + 1}`,
        mode: "move",
        href: namesSessionHref("move"),
      }
    : { label: "Learn more names anyway", mode: "more", href: namesSessionHref("more") };
}

/** One line for the practice page's Names card. */
export function namesPlanSummary(
  plan: NamesPlan,
  opts: { started: boolean; pace: number },
): string {
  const { primary } = plan;
  if (!opts.started) return `Start with Set 1 · ${opts.pace} new names a day`;
  const learning =
    plan.learningCount > 0 ? ` · ${namesCount(plan.learningCount)} still learning` : "";
  switch (primary.kind) {
    case "continue":
    case "keep":
      return `${namesPrimaryAction(primary).label}${learning}`;
    case "review":
      return `${namesCount(primary.sessionCount)} to review`;
    case "done":
      return "Done for today · nothing to review";
  }
}
