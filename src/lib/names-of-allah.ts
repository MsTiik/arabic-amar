import { NAMES_OF_ALLAH, type NameOfAllah } from "@/data/names-of-allah";
import { foldForSearch } from "@/lib/diacritics";
import { makeMatchPairsDeck, makeMultipleChoiceDeck, shuffle } from "@/lib/exercises";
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

const NAME_SETS: NameOfAllah[][] = Array.from(
  { length: NAMES_OF_ALLAH_SET_COUNT },
  (_, index) =>
    NAMES_OF_ALLAH.slice(
      index * NAMES_OF_ALLAH_SET_SIZE,
      (index + 1) * NAMES_OF_ALLAH_SET_SIZE,
    ),
);

/** The 99 names in list order, split into 11 numbered sets of 9. */
export function getNamesOfAllahSets(): NameOfAllah[][] {
  return NAME_SETS;
}

/** 0-based set index for a name id, or -1 if the id is unknown. */
export function setIndexForNameId(nameId: string): number {
  const index = NAMES_OF_ALLAH.findIndex((name) => name.id === nameId);
  return index < 0 ? -1 : Math.floor(index / NAMES_OF_ALLAH_SET_SIZE);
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
  total: number;
}

export function getNameSetProgress(progress: UserProgress): NameSetProgress[] {
  return NAME_SETS.map((names, index) => {
    let started = 0;
    let known = 0;
    for (const name of names) {
      const record = progress.words[nameOfAllahWordId(name)];
      if (!record) continue;
      started += 1;
      if (record.mastery >= 2) known += 1;
    }
    return { index, number: index + 1, names, started, known, total: names.length };
  });
}

/** First set with an unstarted name; null once all 99 are started. */
export function getCurrentNameSetIndex(progress: UserProgress): number | null {
  const index = NAME_SETS.findIndex((names) =>
    names.some((name) => !isNameStarted(progress, name)),
  );
  return index < 0 ? null : index;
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

export const NAMES_OF_ALLAH_MAX_DUE_PER_SESSION = 9;

const NAMES_DECK_ID = "deck-names-of-allah";
const VOCAB_BY_ID = new Map(NAMES_OF_ALLAH_VOCAB.map((entry) => [entry.id, entry]));
const DAY_MS = 24 * 60 * 60 * 1000;

function introCard(name: NameOfAllah): ExerciseQuestion {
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

function matchRound(vocab: VocabEntry[]): ExerciseQuestion[] {
  return makeMatchPairsDeck(vocab, {
    id: NAMES_DECK_ID,
    title: "",
    pairsPerRound: NAMES_OF_ALLAH_SET_SIZE,
  })
    .questions.slice(0, 1)
    .map((question) => ({
      ...question,
      prompt: "Match each name with its meaning.",
    }));
}

/**
 * One Names of Allah session: meet the target set's new names (ungraded
 * intro cards), recall them alongside up to 9 due names (multiple choice,
 * shuffled), then one match round. The target is the current set (Continue)
 * or `setIndex` (practise that whole set). Returns null when there is
 * nothing new and nothing due.
 */
export function buildNamesOfAllahSessionDeck(
  progress: UserProgress,
  opts: { setIndex?: number; now?: Date } = {},
): ExerciseDeck | null {
  const now = opts.now ?? new Date();
  const seed = Math.floor(now.getTime() / DAY_MS);
  const explicit =
    opts.setIndex !== undefined &&
    opts.setIndex >= 0 &&
    opts.setIndex < NAMES_OF_ALLAH_SET_COUNT;
  const targetIndex = explicit ? opts.setIndex! : getCurrentNameSetIndex(progress);
  const dueIds = getDueNameIds(progress, now);
  const toVocab = (ids: string[]) => ids.map((id) => VOCAB_BY_ID.get(id)!);

  let intros: ExerciseQuestion[] = [];
  let recallIds: string[];
  let matchIds: string[];
  let setNumber: number;
  let title: string;

  if (targetIndex === null) {
    recallIds = dueIds.slice(0, NAMES_OF_ALLAH_MAX_DUE_PER_SESSION);
    matchIds = recallIds;
    setNumber = 0;
    title = "Names of Allah · Review";
  } else {
    const setNames = NAME_SETS[targetIndex];
    const unstarted = setNames.filter((name) => !isNameStarted(progress, name));
    intros = unstarted.map(introCard);
    const setRecall = (explicit ? setNames : unstarted).map(nameOfAllahWordId);
    const included = new Set(setRecall);
    const due = dueIds
      .filter((id) => !included.has(id))
      .slice(0, NAMES_OF_ALLAH_MAX_DUE_PER_SESSION);
    recallIds = [...setRecall, ...due];
    matchIds = setNames.map(nameOfAllahWordId);
    setNumber = targetIndex + 1;
    title = `Names of Allah · Set ${setNumber} of ${NAMES_OF_ALLAH_SET_COUNT}`;
  }

  if (intros.length === 0 && recallIds.length === 0) return null;

  const recall = shuffle(
    makeMultipleChoiceDeck(toVocab(recallIds), NAMES_OF_ALLAH_VOCAB, "ar-to-en", {
      id: NAMES_DECK_ID,
      title,
    }).questions,
    seed,
  );
  const match = matchIds.length >= 2 ? matchRound(toVocab(matchIds)) : [];

  return {
    id: NAMES_DECK_ID,
    title,
    topicSlug: NAMES_OF_ALLAH_TOPIC_SLUG,
    setNumber,
    questions: [...intros, ...recall, ...match],
  };
}

export function summarizeNamesOfAllahProgress(progress: UserProgress): {
  total: number;
  known: number;
  mastered: number;
  familiar: number;
  learning: number;
  new: number;
} {
  let mastered = 0;
  let familiar = 0;
  let learning = 0;
  for (const id of NAMES_OF_ALLAH_WORD_IDS) {
    const mastery = progress.words[id]?.mastery ?? 0;
    if (mastery >= 3) mastered += 1;
    else if (mastery >= 2) familiar += 1;
    else if (mastery >= 1) learning += 1;
  }
  const total = NAMES_OF_ALLAH_WORD_IDS.length;
  return {
    total,
    known: mastered + familiar,
    mastered,
    familiar,
    learning,
    new: total - mastered - familiar - learning,
  };
}

export type NamesNudge =
  | { kind: "due"; dueCount: number }
  | { kind: "continue"; setNumber: number; newCount: number };

/**
 * The gentle "come back to the Names" card for the end of a main session.
 * Only for learners who have started at least one name: it must never push
 * the collection on anyone who hasn't chosen it.
 */
export function getNamesNudge(
  progress: UserProgress,
  now: Date = new Date(),
): NamesNudge | null {
  if (!hasStartedNames(progress)) return null;
  const dueCount = getDueNameIds(progress, now).length;
  if (dueCount > 0) return { kind: "due", dueCount };
  const current = getCurrentNameSetIndex(progress);
  if (current === null) return null;
  const newCount = NAME_SETS[current].filter(
    (name) => !isNameStarted(progress, name),
  ).length;
  return { kind: "continue", setNumber: current + 1, newCount };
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
