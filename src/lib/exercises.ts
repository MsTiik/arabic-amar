import { ALPHABET } from "@/data/foundations";
import { getAudioForWord, isClearRecording } from "./audio";
import type {
  CardForm,
  ExerciseDeck,
  ExerciseKind,
  ExerciseOption,
  ExerciseQuestion,
  GrammarRule,
  MatchPair,
  VocabEntry,
} from "./types";

/** Deterministic but per-deck shuffled order. */
export function shuffle<T>(arr: T[], seed: number): T[] {
  const a = [...arr];
  let s = seed || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const r = (s / 233280) * (i + 1);
    const j = Math.floor(r);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/** Each meaning in a gloss: "so / then" is "so" and "then", so it clashes with "then". */
function meanings(english: string): string[] {
  return english
    .toLowerCase()
    .split(/[/,;]/)
    .map((part) => part.trim().replace(/^(?:an?|the|to)\s+/, ""))
    .filter(Boolean);
}

/**
 * Remembers which words are already on screen. `add` refuses one with the same
 * Arabic or a meaning in common: side by side, a learner couldn't tell which of
 * the two is the "right" one.
 */
function distinctWords() {
  const seen = new Set<string>();
  return {
    add(v: VocabEntry): boolean {
      const keys = [`ar:${v.arabic}`, ...meanings(v.english).map((meaning) => `en:${meaning}`)];
      if (keys.some((key) => seen.has(key))) return false;
      keys.forEach((key) => seen.add(key));
      return true;
    },
  };
}

function pickDistractors(
  pool: VocabEntry[],
  exclude: VocabEntry,
  count: number,
  seed: number,
): VocabEntry[] {
  const candidates = pool.filter((v) => v.id !== exclude.id);
  // Prefer same-category distractors when available.
  const sameCat = candidates.filter((v) => v.category === exclude.category);
  const others = candidates.filter((v) => v.category !== exclude.category);
  const ordered = shuffle(sameCat, seed).concat(shuffle(others, seed + 1));
  const shown = distinctWords();
  shown.add(exclude);
  const picked: VocabEntry[] = [];
  for (const candidate of ordered) {
    if (picked.length >= count) break;
    if (shown.add(candidate)) picked.push(candidate);
  }
  return picked;
}

/**
 * Some entries (e.g. Hijri month rows whose English column was a long
 * rowspanned explanation lifted to topic.notes) end up without a usable
 * English gloss. Skip those so flashcards/MC/fill don't show empty prompts
 * or blank option buttons.
 */
function withEnglish(vocab: VocabEntry[]): VocabEntry[] {
  return vocab.filter((v) => v.english && v.english.trim() !== "");
}

function withPronunciation(vocab: VocabEntry[]): VocabEntry[] {
  return vocab.filter((v) => v.pronunciation && v.pronunciation.trim() !== "");
}

function pronunciation(vocab: VocabEntry): string {
  return vocab.pronunciation ?? "";
}

/** Question kinds whose `promptHint` is NOT a transliteration of the Arabic
 *  that plays (connecting-letters puts the English meaning there). */
const HINT_IS_NOT_TRANSLIT = new Set<ExerciseKind>(["connecting-letters"]);

/**
 * The word a screen reader should name on a question's speaker button
 * ("Play pronunciation of raʾs"). Never `question.prompt`: that is the
 * instruction ("What does this word mean?"), not the word being played.
 * Prefers the transliteration, which an English voice can read, and falls back
 * to the Arabic that actually plays.
 */
/** Questions that are scored: every card except ungraded intro flashcards. */
export function gradedQuestionCount(deck: ExerciseDeck): number {
  return deck.questions.filter((question) => !question.intro).length;
}

/** Suffix on the id of a re-asked copy of a missed question. */
export const REQUEUE_SUFFIX = "__again";

export function isRequeuedCopy(question: ExerciseQuestion): boolean {
  return question.id.endsWith(REQUEUE_SUFFIX);
}

/**
 * Re-ask a missed question once: insert a copy (id suffixed `__again`) `gap`
 * questions after the next one, or at the end if the deck is shorter. Intro
 * cards, match-pairs questions and copies themselves are never requeued.
 * Returns a new array; the input is untouched.
 */
export function requeueMissed(
  questions: ExerciseQuestion[],
  index: number,
  gap = 3,
): ExerciseQuestion[] {
  const missed = questions[index];
  if (
    !missed ||
    missed.intro ||
    missed.kind === "match-pairs" ||
    isRequeuedCopy(missed)
  ) {
    return questions;
  }
  const at = Math.min(index + 1 + gap, questions.length);
  return [
    ...questions.slice(0, at),
    { ...missed, id: missed.id + REQUEUE_SUFFIX },
    ...questions.slice(at),
  ];
}

export interface AttemptRecord {
  wordId: string;
  correct: boolean;
  opts: { dueReview: boolean; countInDaily?: boolean };
}

/**
 * The progress attempts one answer should record. A paired unit records each
 * of its words, but only the first moves the daily counters. A re-asked copy
 * records nothing: it is extra practice only, so a same-day retry can't undo
 * a lapse in the schedule or double-count a miss.
 */
export function attemptsToRecord(
  question: ExerciseQuestion,
  correct: boolean,
  { dueReview }: { dueReview: boolean },
): AttemptRecord[] {
  if (isRequeuedCopy(question)) return [];
  if (question.wordIds?.length) {
    return question.wordIds.map((wordId, i) => ({
      wordId,
      correct,
      opts: { dueReview, countInDaily: i === 0 },
    }));
  }
  if (question.wordId) return [{ wordId: question.wordId, correct, opts: { dueReview } }];
  return [];
}

export function speakerLabelFor(question: ExerciseQuestion): string {
  const arabic = question.audioArabic ?? question.promptArabic ?? "";
  const hint = question.promptHint?.trim();
  if (hint && !HINT_IS_NOT_TRANSLIT.has(question.kind)) {
    // A multi-form card's hint lists every form ("kataba · yaktubu"); name the
    // one that plays when audioArabic picks a single form.
    if (question.audioArabic && question.promptArabic?.includes(" · ")) {
      const forms = question.promptArabic.split(" · ");
      const hints = hint.split(" · ");
      const i = forms.indexOf(question.audioArabic);
      if (i >= 0 && hints.length === forms.length) return hints[i];
    }
    return hint;
  }
  return arabic;
}

export function makeFlashcardDeck(
  vocab: VocabEntry[],
  opts: { id: string; title: string; topicSlug?: string; lessonId?: string },
): ExerciseDeck {
  const questions: ExerciseQuestion[] = withEnglish(vocab).map((v, idx) => {
    const forms = v.cardForms ?? [];
    const notes = v.cardNotes?.length ? { answerNotes: v.cardNotes } : {};
    if (forms.length > 1) {
      // A verb card: every form on the front, each form's meaning on the back.
      return {
        id: `${v.id}__flash_${idx}`,
        kind: "flashcard",
        wordId: v.id,
        prompt: v.english,
        promptArabic: forms.map((form) => form.arabic).join(" · "),
        promptHint: forms.map((form) => form.pronunciation).join(" · "),
        audioArabic: v.arabic,
        answerForms: forms,
        ...notes,
      };
    }
    return {
      id: `${v.id}__flash_${idx}`,
      kind: "flashcard",
      wordId: v.id,
      prompt: v.english,
      promptArabic: v.arabic,
      promptHint: v.pronunciation,
      ...notes,
    };
  });
  return { ...opts, questions };
}

/** Days since the epoch: rotates which form a multi-form card asks about. */
function dayNumber(): number {
  return Math.floor(Date.now() / 86400000);
}

/**
 * A multiple-choice question about one form of a multi-form card (a verb).
 * Asking for the Arabic offers the verb's own forms as the choices, so the
 * learner has to tell past, present, command and verbal noun apart.
 */
function formQuestion(
  v: VocabEntry,
  pool: VocabEntry[],
  direction: "en-to-ar" | "ar-to-en" | "translit-to-ar",
  kind: ExerciseKind,
  idx: number,
  seed: number,
): ExerciseQuestion {
  const forms = v.cardForms ?? [];
  const formIndex = (idx + seed) % forms.length;
  const form = forms[formIndex];
  const base = {
    id: `${v.id}__mc_${direction}_${idx}`,
    kind,
    wordId: v.id,
    answerWord: { arabic: form.arabic, pronunciation: form.pronunciation, english: form.english },
  };

  // Arabic-to-English quizzes (the default) alternate: one time "which form
  // is this?" with the verb's own forms as choices, the next its meaning.
  if (direction === "ar-to-en" && (idx + seed) % 2 === 0) {
    return formQuestion(v, pool, "en-to-ar", "multiple-choice-en-to-ar", idx, seed);
  }

  if (direction === "ar-to-en") {
    const seen = new Set([form.english]);
    const distractors: ExerciseOption[] = [];
    const candidates = pickDistractors(pool, v, pool.length, idx + 1);
    const sameForm = (other: VocabEntry) => Boolean(other.cardForms?.some((f) => f.label === form.label));
    // Prefer the same form of other verbs, so "he writes" sits beside "he reads", not "library".
    for (const other of [...candidates.filter(sameForm), ...candidates.filter((other) => !sameForm(other))]) {
      if (distractors.length === 3) break;
      const otherForm = other.cardForms?.find((f) => f.label === form.label);
      const text = otherForm?.english ?? other.english;
      if (!text || seen.has(text)) continue;
      seen.add(text);
      distractors.push({
        id: `opt-${other.id}`,
        text,
        isArabic: false,
        counterpart: otherForm?.arabic ?? other.arabic,
      });
    }
    const correct: ExerciseOption = { id: `opt-${v.id}`, text: form.english, isArabic: false };
    return {
      ...base,
      prompt: "What does this word mean?",
      promptArabic: form.arabic,
      promptHint: form.pronunciation,
      options: shuffle([correct, ...distractors], idx + 7),
      correctAnswerId: correct.id,
    };
  }

  const withTranslit = direction === "en-to-ar";
  const own: ExerciseOption[] = forms.map((f, i) => ({
    id: `opt-${v.id}-form-${i}`,
    text: f.arabic,
    isArabic: true,
    counterpart: f.english,
    ...(withTranslit ? { translit: f.pronunciation } : {}),
  }));
  const padding = pickDistractors(withPronunciation(pool), v, Math.max(0, 4 - own.length), idx + 1).map(
    (other): ExerciseOption => ({
      id: `opt-${other.id}`,
      text: other.arabic,
      isArabic: true,
      counterpart: other.english,
      ...(withTranslit && other.pronunciation ? { translit: other.pronunciation } : {}),
    }),
  );
  return {
    ...base,
    prompt: withTranslit ? `${form.label} of “${v.english}”` : form.pronunciation,
    promptHint: withTranslit ? form.pronunciation : `${form.label}: ${form.english}`,
    options: shuffle([...own, ...padding], idx + 7),
    correctAnswerId: own[formIndex].id,
  };
}

export function makeMultipleChoiceDeck(
  vocab: VocabEntry[],
  pool: VocabEntry[],
  direction: "en-to-ar" | "ar-to-en" | "translit-to-ar",
  opts: { id: string; title: string; topicSlug?: string; lessonId?: string },
  /** Rotates which form a multi-form card asks about; defaults to today. */
  formSeed: number = dayNumber(),
): ExerciseDeck {
  const kindMap: Record<typeof direction, ExerciseKind> = {
    "en-to-ar": "multiple-choice-en-to-ar",
    "ar-to-en": "multiple-choice-ar-to-en",
    "translit-to-ar": "multiple-choice-translit-to-ar",
  };
  const kind = kindMap[direction];
  // Directions that depend on english need entries (and a distractor pool)
  // that actually have an english gloss; otherwise prompts/options render blank.
  const needsEnglish = direction === "en-to-ar" || direction === "ar-to-en";
  const sourceVocab = needsEnglish ? withEnglish(vocab) : withPronunciation(vocab);
  const sourcePool = needsEnglish ? withEnglish(pool) : withPronunciation(pool);
  const questions: ExerciseQuestion[] = sourceVocab.map((v, idx) => {
    if ((v.cardForms?.length ?? 0) > 1) return formQuestion(v, sourcePool, direction, kind, idx, formSeed);
    const distractors = pickDistractors(sourcePool, v, 3, idx + 1);
    const allCandidates = [v, ...distractors];
    const shuffled = shuffle(allCandidates, idx + 7);
    const correctId = `opt-${v.id}`;
    let prompt = "";
    let promptArabic: string | undefined;
    let promptHint: string | undefined;
    let optionRender: (e: VocabEntry) => {
      text: string;
      isArabic: boolean;
      translit?: string;
    };

    if (direction === "en-to-ar") {
      prompt = v.english;
      promptHint = v.pronunciation;
      optionRender = (e) => ({
        text: e.arabic,
        isArabic: true,
        translit: e.pronunciation,
      });
    } else if (direction === "ar-to-en") {
      promptArabic = v.arabic;
      prompt = "What does this word mean?";
      promptHint = v.pronunciation;
      optionRender = (e) => ({ text: e.english, isArabic: false });
    } else {
      prompt = pronunciation(v);
      promptHint = v.english;
      // Intentionally NOT setting `translit` on options here: the prompt IS the
      // transliteration, so a per-option reveal would let the user click each
      // option's hint until one matches the prompt without reading any Arabic.
      optionRender = (e) => ({ text: e.arabic, isArabic: true });
    }

    const options = shuffled.map((e) => {
      const r = optionRender(e);
      return {
        id: `opt-${e.id}`,
        text: r.text,
        isArabic: r.isArabic,
        counterpart: r.isArabic ? e.english : e.arabic,
        ...(r.translit ? { translit: r.translit } : {}),
      };
    });

    return {
      id: `${v.id}__mc_${direction}_${idx}`,
      kind,
      wordId: v.id,
      prompt,
      promptArabic,
      promptHint,
      options,
      correctAnswerId: correctId,
      answerWord: { arabic: v.arabic, pronunciation: v.pronunciation, english: v.english },
    };
  });
  return { ...opts, questions };
}

/** What a word can be asked as by ear, and the words that sound the same. */
function listeningIndex(pool: VocabEntry[]) {
  const recordingOf = (arabic: string) => getAudioForWord(arabic)?.url;
  const bySound = new Map<string, VocabEntry[]>();
  for (const word of withEnglish(pool)) {
    const url = recordingOf(word.arabic);
    if (url) bySound.set(url, [...(bySound.get(url) ?? []), word]);
  }
  const sameSound = (word: VocabEntry, form: CardForm) =>
    (bySound.get(recordingOf(form.arabic) ?? "") ?? []).filter((other) => other.id !== word.id);
  const heardForms = (word: VocabEntry): CardForm[] => {
    const forms: CardForm[] =
      (word.cardForms?.length ?? 0) > 1
        ? word.cardForms!
        : [{ label: "", arabic: word.arabic, pronunciation: word.pronunciation ?? "", english: word.english }];
    return forms.filter((form) => {
      if (!isClearRecording(form.arabic)) return false;
      // أَنْتَ and أَنْتِ share one recording, so nobody could tell which was meant.
      const own = new Set(meanings(form.english));
      return sameSound(word, form).every(
        (other) => other.arabic === form.arabic || meanings(other.english).some((meaning) => own.has(meaning)),
      );
    });
  };
  return { sameSound, heardForms };
}

/** The words that can be asked by ear. */
export function listeningWords(vocab: VocabEntry[], pool: VocabEntry[] = vocab): VocabEntry[] {
  const { heardForms } = listeningIndex(pool);
  return withEnglish(vocab).filter((word) => heardForms(word).length > 0);
}

/**
 * Hear a word, choose its meaning. Only words whose recording is clear enough
 * to stand alone are asked; a verb is asked in a form that has one.
 */
export function makeListeningDeck(
  vocab: VocabEntry[],
  pool: VocabEntry[],
  opts: { id: string; title: string; topicSlug?: string; lessonId?: string },
  formSeed: number = dayNumber(),
): ExerciseDeck {
  const sourcePool = withEnglish(pool);
  const { sameSound, heardForms } = listeningIndex(pool);
  const questions: ExerciseQuestion[] = [];
  withEnglish(vocab).forEach((v, idx) => {
    const heard = heardForms(v);
    if (heard.length === 0) return;
    const form = heard[(idx + formSeed) % heard.length];
    const soundsAlike = sameSound(v, form);
    const others = sourcePool.filter((other) => !soundsAlike.includes(other));
    const sameForm = (other: VocabEntry) => other.cardForms?.find((f) => f.label === form.label);
    const candidates = pickDistractors(others, { ...v, english: form.english }, form.label ? others.length : 6, idx + 1);
    // A verb form sits beside the same form of other verbs, not beside nouns.
    const ordered = form.label
      ? [...candidates.filter(sameForm), ...candidates.filter((other) => !sameForm(other))]
      : candidates;
    const correct: ExerciseOption = { id: `opt-${v.id}`, text: form.english, isArabic: false };
    const shown = new Set([form.english]);
    const wrong: ExerciseOption[] = [];
    for (const other of ordered) {
      if (wrong.length === 3) break;
      const otherForm = form.label ? sameForm(other) : undefined;
      const text = otherForm?.english ?? other.english;
      if (shown.has(text)) continue;
      shown.add(text);
      wrong.push({ id: `opt-${other.id}`, text, isArabic: false, counterpart: otherForm?.arabic ?? other.arabic });
    }
    questions.push({
      id: `${v.id}__listen_${idx}`,
      kind: "listening",
      wordId: v.id,
      prompt: "What does this word mean?",
      audioArabic: form.arabic,
      options: shuffle([correct, ...wrong], idx + 7),
      correctAnswerId: correct.id,
      answerWord: { arabic: form.arabic, pronunciation: form.pronunciation, english: form.english },
    });
  });
  return { ...opts, questions };
}

export function makeFillBlankDeck(
  vocab: VocabEntry[],
  opts: { id: string; title: string; topicSlug?: string; lessonId?: string },
): ExerciseDeck {
  const questions: ExerciseQuestion[] = withPronunciation(withEnglish(vocab)).map((v, idx) => ({
    id: `${v.id}__fillblank_${idx}`,
    kind: "fill-blank-translit",
    wordId: v.id,
    prompt: v.english,
    promptArabic: v.arabic,
    acceptableAnswers: normalizeAnswers(pronunciation(v)),
  }));
  return { ...opts, questions };
}

export function makeGenderQuizDeck(
  vocab: VocabEntry[],
  opts: { id: string; title: string; topicSlug?: string; lessonId?: string },
): ExerciseDeck {
  const filtered = vocab.filter((v) => v.gender === "M" || v.gender === "F");
  const questions: ExerciseQuestion[] = filtered.map((v, idx) => {
    const correctId = v.gender === "M" ? "opt-M" : "opt-F";
    return {
      id: `${v.id}__gender_${idx}`,
      kind: "gender-quiz",
      wordId: v.id,
      prompt: "Is this word masculine or feminine?",
      promptArabic: v.arabic,
      promptHint: v.pronunciation,
      options: [
        { id: "opt-M", text: "Masculine (مذكر)" },
        { id: "opt-F", text: "Feminine (مؤنث)" },
      ],
      correctAnswerId: correctId,
    };
  });
  return { ...opts, questions };
}

export function makeOrderingDeck(
  vocab: VocabEntry[],
  opts: {
    id: string;
    title: string;
    topicSlug?: string;
    lessonId?: string;
    orderBy: "numericValue" | "weekdayIndex" | "monthIndex";
  },
): ExerciseDeck {
  const sortable = vocab
    .filter((v) => typeof v[opts.orderBy] === "number")
    .sort((a, b) => (a[opts.orderBy] as number) - (b[opts.orderBy] as number));
  if (sortable.length < 4) {
    return { id: opts.id, title: opts.title, topicSlug: opts.topicSlug, lessonId: opts.lessonId, questions: [] };
  }
  // Pick groups of 5–7 in order, ask user to put them in correct sequence.
  const chunks: VocabEntry[][] = [];
  // A week stays whole: groups of six would never ask about Saturday.
  const chunkSize = opts.orderBy === "weekdayIndex" ? sortable.length : Math.min(6, sortable.length);
  for (let i = 0; i + chunkSize <= sortable.length; i += chunkSize) {
    chunks.push(sortable.slice(i, i + chunkSize));
  }
  if (chunks.length === 0) chunks.push(sortable.slice(0, chunkSize));

  const questions: ExerciseQuestion[] = chunks.map((chunk, idx) => ({
    id: `${opts.id}__ordering_${idx}`,
    kind: "ordering",
    prompt: orderingPrompt(opts.orderBy),
    options: shuffle(chunk, idx + 11).map((v) => ({
      id: `opt-${v.id}`,
      text: v.arabic,
      isArabic: true,
      translit: v.pronunciation,
    })),
    correctOrder: chunk.map((v) => `opt-${v.id}`),
  }));
  return {
    id: opts.id,
    title: opts.title,
    topicSlug: opts.topicSlug,
    lessonId: opts.lessonId,
    questions,
  };
}

function orderingPrompt(orderBy: "numericValue" | "weekdayIndex" | "monthIndex"): string {
  if (orderBy === "numericValue") return "Arrange these numbers from smallest to largest.";
  if (orderBy === "weekdayIndex") return "Put the days of the week in order, starting from Sunday.";
  return "Put the months in calendar order.";
}

/** Letters only: accents, ʿ and ʾ (also typed as 3, 2 or an apostrophe),
 *  hyphens, spaces and doubled long vowels don't decide whether it's right. */
function foldTranslit(input: string): string {
  return input
    .normalize("NFKD")
    .toLowerCase()
    .replace(/7/g, "h")
    .replace(/[^a-z]/g, "")
    .replace(/a+/g, "a")
    .replace(/ii+|ee+/g, "i")
    .replace(/uu+|oo+/g, "u");
}

/** Without its case ending (-un, -in, -an), which learners often leave off.
 *  Not a long vowel (lisān) and not a whole short word (min). */
function withoutCaseEnding(word: string): string | null {
  const stem = /^(.+)[uia]n$/i.exec(word.normalize("NFC"))?.[1];
  return stem && foldTranslit(stem).length > 1 && /[aeiou]/.test(foldTranslit(stem)) ? stem : null;
}

/** The ways of typing a transliteration that count as right; the first is the
 *  spelling to show. "kitāb / kutub" accepts either word or both, and
 *  "ṣifr(un)" works with or without the ending in brackets. */
export function normalizeAnswers(input: string): string[] {
  if (!input.trim()) return [];
  const spellings = [input, ...(input.includes("/") ? input.split("/") : [])].flatMap((text) => [
    text,
    text.replace(/\(.*?\)/g, ""),
  ]);
  const out = new Set([input.toLowerCase().trim()]);
  for (const spelling of spellings.map((text) => text.trim())) {
    out.add(foldTranslit(spelling));
    const stem = withoutCaseEnding(spelling);
    if (stem) out.add(foldTranslit(stem));
  }
  return [...out].filter(Boolean);
}

export function checkFillBlankAnswer(input: string, accepted: string[]): boolean {
  return normalizeAnswers(input).some((variant) => accepted.includes(variant));
}

export function checkOrderingAnswer(submitted: string[], correct: string[]): boolean {
  if (submitted.length !== correct.length) return false;
  return submitted.every((id, i) => id === correct[i]);
}

/* ---------- Match pairs ---------- */

/** Build a match-pairs deck where each "question" presents a small set of
 *  pairs (default 6) the user must reconnect by tapping. We chunk the input
 *  vocab into rounds and produce one question per round.
 */
export function makeMatchPairsDeck(
  vocab: VocabEntry[],
  opts: {
    id: string;
    title: string;
    topicSlug?: string;
    lessonId?: string;
    pairsPerRound?: number;
  },
): ExerciseDeck {
  const usable = withEnglish(vocab);
  const pairsPerRound = opts.pairsPerRound ?? 6;
  if (usable.length < 2) {
    return { ...opts, questions: [] };
  }
  let waiting = shuffle(usable, 17);
  const questions: ExerciseQuestion[] = [];
  while (waiting.length > 0) {
    // A word that looks like one already in the round waits for a later round.
    const shown = distinctWords();
    const chunk: VocabEntry[] = [];
    const later: VocabEntry[] = [];
    for (const v of waiting) {
      const fits = chunk.length < pairsPerRound && shown.add(v);
      (fits ? chunk : later).push(v);
    }
    waiting = later;
    if (chunk.length < 2) break; // can't make a meaningful round with 1 pair
    const pairs: MatchPair[] = chunk.map((v) => ({
      id: `pair-${v.id}`,
      leftText: v.arabic,
      leftIsArabic: true,
      leftTranslit: v.pronunciation,
      rightText: v.english,
    }));
    questions.push({
      id: `${opts.id}__match_${questions.length}`,
      kind: "match-pairs",
      prompt: "Match each Arabic word with its English meaning.",
      pairs,
    });
  }
  return { ...opts, questions };
}

/* ---------- Which letter? ---------- */

/** Map of every Arabic glyph (any positional form) → the letter's transliterated
 *  name. Used to build the which-letter drill. */
function buildLetterIndex(): Array<{
  name: string;
  nameArabic: string;
  glyph: string;
  position: "isolated" | "initial" | "medial" | "final";
}> {
  const out: Array<{
    name: string;
    nameArabic: string;
    glyph: string;
    position: "isolated" | "initial" | "medial" | "final";
  }> = [];
  for (const letter of ALPHABET) {
    for (const position of ["isolated", "initial", "medial", "final"] as const) {
      const glyph = letter.forms[position];
      // Skip non-connector duplicates: for non-connectors the
      // initial==isolated and medial==final visually, so showing them as
      // separate questions would feel like a trick.
      if (
        letter.nonConnector &&
        (position === "initial" || position === "medial")
      ) {
        continue;
      }
      out.push({
        name: letter.name,
        nameArabic: letter.nameArabic,
        glyph,
        position,
      });
    }
  }
  return out;
}

/** Build a which-letter deck. Each question shows a glyph (one positional
 *  form of one letter) and asks the learner to pick the letter's name from
 *  4 options.
 */
export function makeWhichLetterDeck(opts: {
  id: string;
  title: string;
  /** How many cards in the deck. Defaults to 12. */
  count?: number;
  /** Bias toward isolated forms (easier) or all positions (harder). */
  positions?: "isolated" | "all";
  /** Changes which letters are asked; the same seed gives the same deck. */
  seed?: number;
}): ExerciseDeck {
  const count = opts.count ?? 12;
  const allEntries = buildLetterIndex().filter((e) =>
    opts.positions === "isolated" ? e.position === "isolated" : true,
  );
  const sampled = shuffle(allEntries, opts.seed ?? 23).slice(0, count);
  // Distractor pool: every distinct letter name.
  const allNames = Array.from(new Set(ALPHABET.map((l) => l.name)));
  const questions: ExerciseQuestion[] = sampled.map((entry, idx) => {
    const distractors = shuffle(
      allNames.filter((n) => n !== entry.name),
      idx + 31,
    ).slice(0, 3);
    const optionList = shuffle([entry.name, ...distractors], idx + 41);
    const correctId = `opt-name-${entry.name}`;
    const options: ExerciseOption[] = optionList.map((name) => ({
      id: `opt-name-${name}`,
      text: name,
    }));
    return {
      id: `${opts.id}__whichletter_${idx}`,
      kind: "which-letter",
      prompt:
        entry.position === "isolated"
          ? "Which letter is this?"
          : `Which letter is this (${entry.position} form)?`,
      promptArabic: entry.glyph,
      options,
      correctAnswerId: correctId,
    };
  });
  return { ...opts, questions };
}

/* ---------- Connecting letters ---------- */

/** Strip diacritics (harakat, shadda, sukūn, etc.) so we can decompose the
 *  word into base letters only. */
function stripArabicDiacritics(input: string): string {
  // U+0610–U+061A: Arabic religious / honorific marks
  // U+064B–U+065F: harakat, sukūn, shaddah, etc.
  // U+0670: superscript alef
  // U+06D6–U+06ED: Qur'ānic annotation signs
  return input.replace(/[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED]/g, "");
}

/** Render an Arabic word as a sequence of *disconnected* letters, each
 *  separated by a small gap so the renderer can't auto-join them. We
 *  intentionally preserve the original character order (right-to-left when
 *  rendered) and just space them out. */
function disconnectArabicWord(input: string): string {
  const stripped = stripArabicDiacritics(input);
  // Spread by codepoints (Arabic chars are all in the BMP so .split('') is
  // safe, but Array.from is more explicit). Skip incidental spaces.
  return Array.from(stripped)
    .filter((c) => c.trim().length > 0)
    .join(" ");
}

/** Build a connecting-letters deck from vocab. For each card, the prompt is
 *  a multi-letter Arabic word rendered with its letters disconnected (e.g.
 *  "ك ت ا ب"), and the options are 4 correctly-connected Arabic words: the
 *  right answer plus 3 same-length distractors.
 */
export function makeConnectingLettersDeck(
  vocab: VocabEntry[],
  opts: { id: string; title: string; count?: number; /** Changes which words are asked. */ seed?: number },
): ExerciseDeck {
  const usable = vocab.filter((v) => {
    const stripped = stripArabicDiacritics(v.arabic).replace(/\s/g, "");
    // Need at least 3 letters to make the connecting question interesting,
    // and the word must be a single token (no spaces) so we don't quiz on
    // multi-word phrases.
    if (stripped.length < 3) return false;
    if (v.arabic.includes(" ")) return false;
    return true;
  });
  if (usable.length < 4) {
    return { ...opts, questions: [] };
  }

  const count = opts.count ?? 12;
  const sampled = shuffle(usable, opts.seed ?? 79).slice(0, count);
  const questions: ExerciseQuestion[] = sampled.map((v, idx) => {
    const targetLen = stripArabicDiacritics(v.arabic).replace(/\s/g, "").length;
    // Prefer same-length distractors so the question can't be solved by
    // counting letters; fall back to nearby lengths if we don't have enough.
    const letters = stripArabicDiacritics(v.arabic);
    const candidates = usable.filter((c) => stripArabicDiacritics(c.arabic) !== letters);
    const sameLen = candidates.filter(
      (c) =>
        stripArabicDiacritics(c.arabic).replace(/\s/g, "").length === targetLen,
    );
    let distractorPool = sameLen;
    if (distractorPool.length < 3) distractorPool = candidates;
    const distractors = shuffle(distractorPool, idx + 83).slice(0, 3);
    const optionEntries = shuffle([v, ...distractors], idx + 89);
    const correctId = `opt-cnx-${idx}-${v.id}`;
    const options: ExerciseOption[] = optionEntries.map((entry) => ({
      id: entry.id === v.id ? correctId : `opt-cnx-${idx}-${entry.id}`,
      text: entry.arabic,
      isArabic: true,
      translit: entry.pronunciation,
    }));
    return {
      id: `${opts.id}__cnx_${idx}`,
      kind: "connecting-letters",
      wordId: v.id,
      prompt: "Pick the word these letters spell when they connect.",
      promptArabic: disconnectArabicWord(v.arabic),
      promptHint: v.english,
      options,
      correctAnswerId: correctId,
    };
  });
  return { ...opts, questions };
}

/* ---------- Cloze (multi-word fill-in-the-blank) ---------- */

/** Build a cloze deck from grammar rule examples that contain a multi-word
 *  Arabic phrase plus an English translation. We blank out the *last* word of
 *  the phrase (the content word in most "هذا/هذه/هل ___" constructions) and
 *  ask the learner to pick the missing word from 4 options.
 *
 *  Per-word transliteration on the visible (non-blanked) words is looked up
 *  from the vocab dictionary when available.
 */
export function makeClozeDeck(
  rules: GrammarRule[],
  vocab: VocabEntry[],
  opts: { id: string; title: string; /** Changes which phrases are asked. */ seed?: number },
): ExerciseDeck {
  // Build a vocab-arabic → pronunciation index for per-word translit on the
  // visible part of the cloze prompt. Both the raw form and a diacritic-folded
  // form are indexed because grammar examples often vary in their
  // diacritization compared to the vocab list.
  const translitIndex = new Map<string, string>();
  for (const v of vocab) {
    if (!v.arabic || !v.pronunciation) continue;
    if (!translitIndex.has(v.arabic)) translitIndex.set(v.arabic, v.pronunciation);
    if (!translitIndex.has(v.arabicFolded))
      translitIndex.set(v.arabicFolded, v.pronunciation);
  }

  // Build a pool of candidate phrases: arabic with 2+ words AND a non-empty
  // english translation. `english.trim()` length check guards against
  // whitespace-only fields slipping through.
  const pool = rules
    .flatMap((r) => r.examples)
    .filter((ex) => {
      const arabicTrimmed = (ex.arabic ?? "").trim();
      const englishTrimmed = (ex.english ?? "").trim();
      if (!arabicTrimmed || !englishTrimmed) return false;
      // Reject doc-parser bullet labels like "=" or "• Hundreds =" that have
      // characters but aren't real translations. Real translations don't
      // start with a bullet or equals sign and contain ≥ 3 ASCII letters.
      if (/^[•=]/.test(englishTrimmed)) return false;
      const letterCount = (englishTrimmed.match(/[A-Za-z]/g) ?? []).length;
      if (letterCount < 3) return false;
      const words = arabicTrimmed.split(/\s+/);
      return words.length >= 2 && words[words.length - 1].length > 0;
    });
  if (pool.length === 0) {
    return { ...opts, questions: [] };
  }
  // Distractor pool: every Arabic content word from the same examples + vocab.
  const distractorWords = new Set<string>();
  for (const ex of pool) {
    const words = ex.arabic.trim().split(/\s+/);
    const last = words[words.length - 1];
    if (last) distractorWords.add(last);
  }
  for (const v of vocab) {
    const w = v.arabic.trim();
    if (w && !w.includes(" ")) distractorWords.add(w);
  }

  const sampled = shuffle(pool, opts.seed ?? 53).slice(0, 12);
  const questions: ExerciseQuestion[] = sampled.flatMap((ex, idx) => {
    const englishTrimmed = (ex.english ?? "").trim();
    if (!englishTrimmed) return []; // belt-and-suspenders against the filter above
    const words = ex.arabic.trim().split(/\s+/);
    const blank = words[words.length - 1];
    const visibleWords = words.slice(0, -1);
    const before = visibleWords.join(" ");
    const distractors = shuffle(
      Array.from(distractorWords).filter((w) => w !== blank),
      idx + 61,
    ).slice(0, 3);
    if (distractors.length < 3) return [];
    const optionList = shuffle([blank, ...distractors], idx + 71);
    const correctId = `opt-cloze-${idx}-${blank}`;
    const options: ExerciseOption[] = optionList.map((w) => ({
      id: `opt-cloze-${idx}-${w}`,
      text: w,
      isArabic: true,
    }));
    // Combine per-word transliterations for visible words; if any word lacks
    // an entry in the vocab dictionary, omit translit for the whole phrase
    // rather than ship a half-rendered hint.
    const translitParts = visibleWords.map((w) => translitIndex.get(w));
    const translit = translitParts.every((p) => p)
      ? translitParts.join(" ")
      : undefined;
    return [
      {
        id: `${opts.id}__cloze_${idx}`,
        kind: "cloze",
        prompt: englishTrimmed,
        promptHint: translit,
        clozeBefore: before,
        clozeAfter: "",
        options,
        correctAnswerId: correctId,
      } satisfies ExerciseQuestion,
    ];
  });
  return { ...opts, questions };
}

/** Check that the user matched all pairs correctly in a match-pairs question.
 *  `submitted` is a Record of leftId → rightId chosen by the user. */
export function checkMatchPairsAnswer(
  submitted: Record<string, string>,
  pairs: MatchPair[],
): boolean {
  if (Object.keys(submitted).length !== pairs.length) return false;
  for (const p of pairs) {
    // Each pair shares the same id on both sides — left option id and right
    // option id are derived from the same `pair.id`.
    if (submitted[p.id] !== p.id) return false;
  }
  return true;
}
