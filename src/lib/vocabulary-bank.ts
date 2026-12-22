import {
  LEVEL_TWO_ACTIONS,
  LEVEL_TWO_CLASSROOM_VOCABULARY,
  LEVEL_TWO_MARKETPLACE_READING,
  LEVEL_TWO_READINGS,
  drillSentences,
  type LevelTwoReading,
  type LevelTwoReadingTokenKind,
} from "@/data/level-two-lessons";
import {
  LEVEL_TWO_VOCAB_THEMES,
  VOCAB_SET_FORM_LABELS,
  type LevelTwoVocabTheme,
  type VocabSetItem,
} from "@/data/level-two-vocab-sets";
import { LEVEL_TWO_LESSON_NOTES, lessonNoteItems, type LevelTwoLessonNotes } from "@/data/level-two-lesson-notes";
import { LEVEL_TWO_GRAMMAR_SHEETS, chartForms, plainArabic } from "@/data/level-two-grammar";
import type { GrammarItem, LevelTwoGrammarSheet } from "@/data/level-two-grammar";
import { VERB_FAMILIES, VERB_FORM_KEYS } from "@/data/verb-families";
import { foldForSearch } from "@/lib/diacritics";
import { NAMES_OF_ALLAH_TOPIC_SLUG, NAMES_OF_ALLAH_VOCAB } from "@/lib/names-of-allah";
import type { SiteContent, Topic, VocabEntry } from "@/lib/types";

export function vocabThemeTopicSlug(theme: Pick<LevelTwoVocabTheme, "slug">): string {
  return `level-2-${theme.slug}`;
}

export function vocabThemeSentenceTopicSlug(theme: Pick<LevelTwoVocabTheme, "slug">): string {
  return `level-2-${theme.slug}-sentences`;
}

export function readingTopicSlug(reading: Pick<LevelTwoReading, "slug">): string {
  return `level-2-${reading.slug}-reading`;
}

export function cliticFreeArabicForms(arabic: string, transliteration: string): string[] {
  const original = foldForSearch(arabic);
  let folded = original;
  let latin = transliteration.toLowerCase();
  const forms: string[] = [];
  const prefix = /^[^\s-]{1,3}-/;

  const add = (form: string) => {
    if (form && form !== original && !forms.includes(form)) forms.push(form);
  };

  if (latin.startsWith("wa-") && folded.startsWith("و")) {
    folded = folded.slice(1);
    latin = latin.slice(3);
    add(folded);
  }

  if (latin.startsWith("li-") && folded.startsWith("ل")) {
    folded = folded.slice(1);
    latin = latin.slice(3);
    if (prefix.test(latin) && folded.startsWith("ل")) folded = folded.slice(1);
    add(folded);
  } else if (prefix.test(latin) && folded.startsWith("ال")) {
    folded = folded.slice(2);
    add(folded);
  }

  return forms;
}

const READING_KIND_LABELS: Record<LevelTwoReadingTokenKind, string> = {
  verb: "Action",
  noun: "Person or thing",
  adjective: "Describing word",
  connector: "Connecting word",
};

export function lessonNotesTopicSlug(notes: Pick<LevelTwoLessonNotes, "slug">): string {
  return `level-2-${notes.slug}`;
}

export function grammarSheetTopicSlug(sheet: Pick<LevelTwoGrammarSheet, "slug">): string {
  return `level-2-${sheet.slug}`;
}

const LEVEL_TWO_TOPICS: readonly { slug: string; name: string }[] = [
  {
    slug: "level-2-classroom",
    name: "Level 2 · Classroom vocabulary",
  },
  {
    slug: "level-2-actions",
    name: "Level 2 · Present-tense actions",
  },
  {
    slug: "level-2-verb-families",
    name: "Level 2 · Verb families",
  },
  {
    slug: "level-2-marketplace-reading",
    name: "Level 2 · Marketplace reading",
  },
  ...LEVEL_TWO_READINGS.map((reading) => ({
    slug: readingTopicSlug(reading),
    name: `Level 2 · ${reading.shortTitle ?? reading.title} reading`,
  })),
  ...LEVEL_TWO_LESSON_NOTES.map((notes) => ({
    slug: lessonNotesTopicSlug(notes),
    name: `Level 2 · ${notes.shortTitle}`,
  })),
  ...LEVEL_TWO_GRAMMAR_SHEETS.map((sheet) => ({
    slug: grammarSheetTopicSlug(sheet),
    name: `Level 2 · ${sheet.title}`,
  })),
  ...LEVEL_TWO_VOCAB_THEMES.flatMap((theme) => [
    { slug: vocabThemeTopicSlug(theme), name: `Level 2 · ${theme.title}` },
    { slug: vocabThemeSentenceTopicSlug(theme), name: `Level 2 · ${theme.title} sentence words` },
  ]),
];

interface LevelTwoBankWord {
  id: string;
  arabic: string;
  pronunciation: string;
  english: string;
  category: string;
  subCategory?: string;
  gender?: VocabEntry["gender"];
  topicSlug: string;
}

const FORM_LABELS = {
  past: "Past",
  present: "Present",
  command: "Command",
  masdar: "Verbal noun",
} as const;

function toVocabEntry(word: LevelTwoBankWord): VocabEntry {
  const arabicSearchForms = cliticFreeArabicForms(word.arabic, word.pronunciation);
  return {
    id: `level-2__${word.id}`,
    arabic: word.arabic,
    arabicFolded: foldForSearch(word.arabic),
    ...(arabicSearchForms.length ? { arabicSearchForms } : {}),
    pronunciation: word.pronunciation,
    english: word.english,
    category: word.category,
    subCategory: word.subCategory,
    gender: word.gender,
    isExtra: false,
    topicSlugs: [word.topicSlug],
    lessonId: word.topicSlug,
  };
}

function grammarSheetBankWords(sheet: LevelTwoGrammarSheet): LevelTwoBankWord[] {
  const topicSlug = grammarSheetTopicSlug(sheet);
  const category = `Level 2 grammar · ${sheet.title}`;
  const words: LevelTwoBankWord[] = [];
  const push = (id: string, subCategory: string, item: { arabic: string; transliteration: string; english: string }) =>
    words.push({
      id: `grammar__${sheet.slug}__${id}`,
      arabic: plainArabic(item.arabic),
      pronunciation: item.transliteration,
      english: item.english,
      category,
      subCategory,
      topicSlug,
    });

  for (const marker of sheet.markers) {
    for (const [index, example] of marker.examples.entries()) {
      push(`${marker.id}-${index + 1}`, `Feminine ending ${marker.symbol}`, example);
    }
  }
  for (const word of sheet.feminineWithoutEnding) {
    push(`feminine-${word.transliteration}`, "Feminine without an ending", word);
  }
  for (const [index, pair] of sheet.pairs.entries()) {
    push(`pair-${index + 1}-m`, "Masculine and feminine pairs", pair.masculine);
    push(`pair-${index + 1}-f`, "Masculine and feminine pairs", pair.feminine);
  }
  for (const word of sheet.demonstrativeWords) {
    push(`word-${word.transliteration}`, "This is… · who or what", word);
  }
  for (const person of sheet.persons) push(`pronoun-${person.id}`, "Pronouns", person.pronoun);
  for (const verb of [sheet.modelVerb, ...sheet.chartVerbs]) {
    for (const form of chartForms(verb, sheet.persons)) {
      push(`verb-${verb.id}-${form.person.id}`, `Verb chart · ${verb.english}`, form);
    }
  }
  const key = (item: GrammarItem) => `${foldForSearch(plainArabic(item.arabic))}\u0000${item.english}`;
  const seen = new Set(words.map((word) => `${foldForSearch(word.arabic)}\u0000${word.english}`));
  const pushNew = (id: string, subCategory: string, item: GrammarItem) => {
    if (seen.has(key(item))) return;
    seen.add(key(item));
    push(id, subCategory, item);
  };
  for (const question of sheet.practice) {
    for (const option of question.options) {
      pushNew(`practice-${question.id}-${option.transliteration}`, "Practice answers", option);
    }
  }
  for (const word of sheet.sentenceWords) {
    pushNew(`sentence-word-${word.transliteration}`, "Words in the examples", word);
  }
  return words;
}

/**
 * Every standalone word or form taught in the reviewed Level 2 material.
 * Keeping this derived from the lesson data means new Level 2 additions are
 * automatically searchable in the vocabulary bank.
 */
export function getLevelTwoVocabularyEntries(): VocabEntry[] {
  const words: LevelTwoBankWord[] = [];

  for (const entry of LEVEL_TWO_CLASSROOM_VOCABULARY) {
    const hasPlural = Boolean(entry.pluralArabic && entry.pluralTransliteration);
    words.push({
      id: `classroom__${entry.id}`,
      arabic: hasPlural ? `${entry.arabic} / ${entry.pluralArabic}` : entry.arabic,
      pronunciation: hasPlural
        ? `${entry.transliteration} / ${entry.pluralTransliteration}`
        : entry.transliteration,
      english: hasPlural ? `${entry.english} (singular / plural)` : entry.english,
      category: "Level 2 classroom vocabulary",
      subCategory: "Classroom words",
      gender: entry.gender,
      topicSlug: "level-2-classroom",
    });
  }

  for (const action of LEVEL_TWO_ACTIONS) {
    words.push({
      id: `action__${action.id}`,
      arabic: action.arabic,
      pronunciation: action.transliteration,
      english: action.english,
      category: "Level 2 present-tense actions",
      subCategory: "Present tense · he",
      topicSlug: "level-2-actions",
    });
  }

  for (const family of VERB_FAMILIES.filter(
    (entry) => entry.levelTwoOrder !== undefined,
  )) {
    for (const formKey of VERB_FORM_KEYS) {
      const form = family.forms[formKey];
      words.push({
        id: `verb-family__${family.id}__${formKey}`,
        arabic: form.arabic,
        pronunciation: form.transliteration,
        english: form.english,
        category: "Level 2 verb families",
        subCategory: `${family.meaning} · ${FORM_LABELS[formKey]}`,
        topicSlug: "level-2-verb-families",
      });
    }

    for (const [index, form] of (family.relatedForms ?? []).entries()) {
      words.push({
        id: `verb-family__${family.id}__related-${index + 1}`,
        arabic: form.arabic,
        pronunciation: form.transliteration,
        english: form.english,
        category: "Level 2 verb families",
        subCategory: `${family.meaning} · ${form.label}`,
        topicSlug: "level-2-verb-families",
      });
    }

    if (family.opposite) {
      words.push({
        id: `verb-family__${family.id}__opposite`,
        arabic: family.opposite.arabic,
        pronunciation: family.opposite.transliteration,
        english: family.opposite.english,
        category: "Level 2 verb families",
        subCategory: `${family.meaning} · Opposite`,
        topicSlug: "level-2-verb-families",
      });
    }

    if (family.relatedNameOfAllah) {
      words.push({
        id: `verb-family__${family.id}__name-of-allah`,
        arabic: family.relatedNameOfAllah.arabic,
        pronunciation: family.relatedNameOfAllah.transliteration,
        english: family.relatedNameOfAllah.english,
        category: "Level 2 verb families",
        subCategory: `${family.meaning} · Related Name of Allah`,
        topicSlug: "level-2-verb-families",
      });
    }
  }

  for (const sentence of LEVEL_TWO_MARKETPLACE_READING) {
    for (const [index, token] of sentence.tokens.entries()) {
      words.push({
        id: `marketplace__${sentence.id}__${index + 1}`,
        arabic: token.arabic,
        pronunciation: token.transliteration,
        english: token.english,
        category: "Level 2 marketplace reading",
        subCategory: READING_KIND_LABELS[token.kind],
        topicSlug: "level-2-marketplace-reading",
      });
    }
  }

  for (const reading of LEVEL_TWO_READINGS) words.push(...readingBankWords(reading));

  for (const sheet of LEVEL_TWO_GRAMMAR_SHEETS) words.push(...grammarSheetBankWords(sheet));

  for (const notes of LEVEL_TWO_LESSON_NOTES) words.push(...lessonNotesBankWords(notes));

  for (const theme of LEVEL_TWO_VOCAB_THEMES) words.push(...vocabThemeBankWords(theme));

  return words.map(toVocabEntry);
}

/** Each distinct word in a reading, its questions and their answers. */
function readingBankWords(reading: LevelTwoReading): LevelTwoBankWord[] {
  const words: LevelTwoBankWord[] = [];
  const seen = new Set<string>();
  const category = `Level 2 · ${reading.shortTitle ?? reading.title}`;
  const addWord = (word: LevelTwoBankWord) => {
    const key = `${word.arabic}\u0000${word.pronunciation}\u0000${word.english}`;
    if (seen.has(key)) return;
    seen.add(key);
    words.push(word);
  };
  const sentences = [
    ...(reading.instruction ? [{ sentence: reading.instruction, part: "Instruction" }] : []),
    ...reading.sentences.map((sentence) => ({ sentence, part: "Reading" })),
    ...reading.questions.flatMap((question) => [
      { sentence: question.question, part: "Question" },
      { sentence: question.answer, part: "Answer" },
    ]),
    ...(reading.questionsHeading ? [{ sentence: reading.questionsHeading, part: "Exercise" }] : []),
    ...(reading.drills ?? []).flatMap((drill) =>
      drillSentences(drill).map((sentence) => ({ sentence, part: `Exercise · ${drill.label}` })),
    ),
  ];
  for (const { sentence, part } of sentences) {
    for (const [index, token] of sentence.tokens.entries()) {
      addWord({
        id: `${reading.slug}__${sentence.id}__${index + 1}`,
        arabic: token.arabic,
        pronunciation: token.transliteration,
        english: token.english,
        category,
        subCategory: `${part} · ${READING_KIND_LABELS[token.kind]}`,
        topicSlug: readingTopicSlug(reading),
      });
    }
  }
  for (const [index, word] of (reading.wordList ?? []).entries()) {
    addWord({
      id: `${reading.slug}__word__${index + 1}`,
      arabic: word.arabic,
      pronunciation: word.transliteration,
      english: word.english,
      category,
      subCategory: "Word list",
      topicSlug: readingTopicSlug(reading),
    });
  }
  for (const [index, phrase] of (reading.phrases ?? []).entries()) {
    addWord({
      id: `${reading.slug}__phrase__${index + 1}`,
      arabic: phrase.arabic,
      pronunciation: phrase.transliteration,
      english: `${phrase.meaning} (lit. ${phrase.literal})`,
      category,
      subCategory: "Useful phrase",
      topicSlug: readingTopicSlug(reading),
    });
  }
  return words;
}

/** Each distinct phrase, sentence and word in a lesson's notes. */
function lessonNotesBankWords(notes: LevelTwoLessonNotes): LevelTwoBankWord[] {
  const words: LevelTwoBankWord[] = [];
  const seen = new Set<string>();
  for (const [index, { item, where }] of lessonNoteItems(notes).entries()) {
    const key = `${foldForSearch(item.arabic)}\u0000${item.english}`;
    if (seen.has(key)) continue;
    seen.add(key);
    words.push({
      id: `${notes.slug}__${index + 1}`,
      arabic: item.arabic,
      pronunciation: item.transliteration,
      english: item.english,
      category: `Level 2 · ${notes.shortTitle}`,
      subCategory: where,
      topicSlug: lessonNotesTopicSlug(notes),
    });
  }
  return words;
}

/** Every form on a theme's word cards, plus each distinct word in their sentences. */
function vocabThemeBankWords(theme: LevelTwoVocabTheme): LevelTwoBankWord[] {
  const words: LevelTwoBankWord[] = [];
  const seenForms = new Set<string>();
  const seenArabic = new Set<string>();
  const seenTokens = new Set<string>();
  const category = `Level 2 · ${theme.title}`;

  const addForm = (item: VocabSetItem, id: string, subCategory: string) => {
    const key = `${foldForSearch(item.arabic)}\u0000${foldForSearch(item.english)}`;
    if (seenForms.has(key)) return;
    seenForms.add(key);
    seenArabic.add(foldForSearch(item.arabic));
    words.push({
      id,
      arabic: item.arabic,
      pronunciation: item.transliteration,
      english: item.english,
      category,
      subCategory,
      topicSlug: vocabThemeTopicSlug(theme),
    });
  };

  for (const set of theme.sets) {
    for (const word of set.words) {
      const name = `${set.title} · ${word.headword.transliteration}`;
      for (const form of word.forms) {
        for (const [index, item] of form.items.entries()) {
          addForm(
            item,
            `${set.slug}__${word.id}__${form.role}__${index + 1}`,
            `${name} · ${VOCAB_SET_FORM_LABELS[form.role].english}`,
          );
        }
      }
      if (!seenArabic.has(foldForSearch(word.headword.arabic))) {
        addForm(word.headword, `${set.slug}__${word.id}__headword`, `${name} · Headword`);
      }
    }
  }

  for (const set of theme.sets) {
    for (const word of set.words) {
      for (const sentence of word.sentences) {
        for (const [index, token] of sentence.tokens.entries()) {
          const arabic = token.arabic.replace(/[()]/g, "");
          const folded = foldForSearch(arabic);
          if (seenArabic.has(folded) || seenTokens.has(folded)) continue;
          seenTokens.add(folded);
          words.push({
            id: `${set.slug}__sentence__${sentence.id}__${index + 1}`,
            arabic,
            pronunciation: token.transliteration.replace(/[()]/g, ""),
            english: token.english,
            category,
            subCategory: `${set.title} · Example sentence · ${word.headword.transliteration}`,
            topicSlug: vocabThemeSentenceTopicSlug(theme),
          });
        }
      }
    }
  }

  return words;
}

/** Merge Level 2 into the vocabulary-only view without changing practice decks. */
export function getVocabularyBankContent(base: SiteContent): {
  vocab: VocabEntry[];
  topics: Topic[];
} {
  const vocab = base.vocab.map((entry) => ({
    ...entry,
    topicSlugs: [...entry.topicSlugs],
  }));
  const entryKey = (entry: VocabEntry) =>
    [
      entry.arabicFolded,
      foldForSearch(entry.pronunciation ?? ""),
      foldForSearch(entry.english),
    ].join("\u0000");
  const entryIndexByContent = new Map(
    vocab.map((entry, index) => [entryKey(entry), index]),
  );

  // Names of Allah are searchable here but are not Level 2 and never enter
  // practice/home vocab: they are appended to this vocabulary-only view.
  const namesEntries = NAMES_OF_ALLAH_VOCAB.map((entry) => ({
    ...entry,
    topicSlugs: [...entry.topicSlugs],
  }));
  for (const entry of [...getLevelTwoVocabularyEntries(), ...namesEntries]) {
    const key = entryKey(entry);
    const existingIndex = entryIndexByContent.get(key);
    if (existingIndex === undefined) {
      entryIndexByContent.set(key, vocab.length);
      vocab.push(entry);
      continue;
    }

    const existing = vocab[existingIndex];
    existing.topicSlugs = [
      ...new Set([...existing.topicSlugs, ...entry.topicSlugs]),
    ];
    existing.arabicSearchForms = [
      ...new Set([
        ...(existing.arabicSearchForms ?? []),
        ...(entry.arabicSearchForms ?? []),
      ]),
    ];
  }

  const firstLevelTwoOrder =
    Math.max(0, ...base.topics.map((topic) => topic.order)) + 1;
  const topics: Topic[] = [
    ...base.topics.map((topic) => ({ ...topic })),
    ...LEVEL_TWO_TOPICS.map((topic, index) => ({
      ...topic,
      order: firstLevelTwoOrder + index,
      lessonIds: [topic.slug],
      vocabCount: vocab.filter((entry) => entry.topicSlugs.includes(topic.slug)).length,
      ruleCount: 0,
      conversationCount: 0,
    })),
    {
      slug: NAMES_OF_ALLAH_TOPIC_SLUG,
      name: "Names of Allah",
      href: "/vocabulary/names-of-allah",
      order: firstLevelTwoOrder + LEVEL_TWO_TOPICS.length,
      lessonIds: [NAMES_OF_ALLAH_TOPIC_SLUG],
      vocabCount: vocab.filter((entry) =>
        entry.topicSlugs.includes(NAMES_OF_ALLAH_TOPIC_SLUG),
      ).length,
      ruleCount: 0,
      conversationCount: 0,
    },
  ];

  return { vocab, topics };
}
