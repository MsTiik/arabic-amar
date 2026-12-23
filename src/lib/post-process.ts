import type {
  CardForm,
  ConjugationEntry,
  ContentTransformResult,
  Lesson,
  SiteContent,
  Topic,
  VocabEntry,
} from "./types";
import { foldForSearch } from "./diacritics";
import { addArticleSukun } from "./tashkeel";

const NOTE_MIN_CHARS = 60;
const NOTE_MIN_REPEATS = 3;

/** Source-doc typo fixes that the parser cannot reasonably do on its own. */
const SPELLING_FIXES: Record<string, string> = {
  ERUOPE: "EUROPE",
};

type KnownVocabularyCorrection = Pick<
  VocabEntry,
  "id" | "arabic" | "pronunciation" | "english"
>;

const ERASER_CORRECTION: KnownVocabularyCorrection = {
  id: "lesson-nouns-in-the-classroom__classroom-singular-and-plural__ممحاة__ممحات__mimhah-mimhat__eraser-erasers",
  arabic: "مِمْحَاة / مَمَاحٍ",
  pronunciation: "mimḥāh / mamāḥin",
  english: "eraser / erasers",
};

const SHARPENER_CORRECTION: KnownVocabularyCorrection = {
  id: "lesson-nouns-in-the-classroom__classroom-singular-and-plural__مبراة__مبرايات__mibrah-mibrayat__sharpener-sharpeners",
  arabic: "مِبْرَاة / مَبَارٍ",
  pronunciation: "mibrāh / mabārin",
  english: "sharpener / sharpeners",
};

const KNOWN_VOCABULARY_CORRECTIONS: Record<string, KnownVocabularyCorrection> = {
  "lesson-nouns-in-the-classroom\u0000ممحاة ممحات": ERASER_CORRECTION,
  "lesson-nouns-in-the-classroom\u0000ممحاة مماح": ERASER_CORRECTION,
  "lesson-nouns-in-the-classroom\u0000مبراة مبرايات": SHARPENER_CORRECTION,
  "lesson-nouns-in-the-classroom\u0000مبراة مبار": SHARPENER_CORRECTION,
};

type VocabularyFormCorrection = Partial<Pick<VocabEntry, "arabic" | "pronunciation" | "english" | "gender">>;

/**
 * Accuracy fixes for Body Parts, Numbers and Time, keyed by lesson and the *unvowelled*
 * Arabic so they keep applying whether or not the source document has been
 * corrected. IDs are left alone, so learner progress carries over.
 *
 * - Hundreds 300–900: مِائَة is the second term of an iḍāfa, so it is
 *   genitive (-in), not nominative (-un).
 * - Time: the singular/plural glosses for "minute" were swapped, the dual had
 *   a transliteration typo, and several words were missing tashkīl.
 * - Eyebrow: listed as feminine because it comes in a pair, but Lisān al-ʿArab
 *   (ح ج ب) has it as masculine only, as does the lesson's own هٰذَا حَاجِبٌ.
 */
const VOCABULARY_FORM_CORRECTIONS: ReadonlyArray<
  readonly [lessonId: string, sourceArabic: string, correction: VocabularyFormCorrection]
> = [
  ["lesson-body-parts", "حَاجِبٌ", { gender: "M" }],
  ["lesson-numbers", "ثَلَاثُمِائَةٌ", { arabic: "ثَلَاثُمِائَةٍ", pronunciation: "thalāthu-miʾatin" }],
  ["lesson-numbers", "أَرْبَعُمِائَةٌ", { arabic: "أَرْبَعُمِائَةٍ", pronunciation: "arbaʿu-miʾatin" }],
  ["lesson-numbers", "خَمْسُمِائَةٌ", { arabic: "خَمْسُمِائَةٍ", pronunciation: "khamsu-miʾatin" }],
  ["lesson-numbers", "سِتُّمِائَةٌ", { arabic: "سِتُّمِائَةٍ", pronunciation: "sittu-miʾatin" }],
  ["lesson-numbers", "سَبْعُمِائَةٌ", { arabic: "سَبْعُمِائَةٍ", pronunciation: "sabʿu-miʾatin" }],
  ["lesson-numbers", "ثَمَانِمِائَةٌ", { arabic: "ثَمَانِمِائَةٍ", pronunciation: "thamāni-miʾatin" }],
  ["lesson-numbers", "تِسْعُمِائَةٌ", { arabic: "تِسْعُمِائَةٍ", pronunciation: "tisʿu-miʾatin" }],
  [
    "lesson-time",
    "دَقيقَة",
    {
      arabic: "دَقِيقَةٌ",
      pronunciation: "daqīqatun",
      english: "minute (singular): used after 1, and after 11 and above",
    },
  ],
  [
    "lesson-time",
    "دَقائِق",
    {
      arabic: "دَقَائِقُ",
      pronunciation: "daqāʾiqu",
      english: "minutes (plural): used after 3 to 10",
    },
  ],
  [
    "lesson-time",
    "دَقيقَتان",
    { arabic: "دَقِيقَتَانِ", pronunciation: "daqīqatāni", english: "two minutes (dual)" },
  ],
  ["lesson-time", "رُبع", { arabic: "رُبْعٌ", pronunciation: "rubʿun" }],
  ["lesson-time", "نِصف", { arabic: "نِصْفٌ", pronunciation: "niṣfun" }],
  ["lesson-time", "السّاعَةُ الواحِدَةُ", { arabic: "السَّاعَةُ الْوَاحِدَةُ" }],
  ["lesson-time", "السّاعَةُ الثّانِيَةُ", { arabic: "السَّاعَةُ الثَّانِيَةُ" }],
  ["lesson-time", "السّاعَةُ الثّالِثَةُ", { arabic: "السَّاعَةُ الثَّالِثَةُ" }],
  ["lesson-time", "السّاعَةُ الرّابِعَةُ", { arabic: "السَّاعَةُ الرَّابِعَةُ" }],
  ["lesson-time", "السّاعَةُ الخامِسَةُ", { arabic: "السَّاعَةُ الْخَامِسَةُ" }],
  ["lesson-time", "السّاعَةُ السّادِسَةُ", { arabic: "السَّاعَةُ السَّادِسَةُ" }],
  ["lesson-time", "السّاعَةُ السّابِعَةُ", { arabic: "السَّاعَةُ السَّابِعَةُ" }],
  ["lesson-time", "السّاعَةُ الثّامِنَةُ", { arabic: "السَّاعَةُ الثَّامِنَةُ" }],
  ["lesson-time", "السّاعَةُ التّاسِعَةُ", { arabic: "السَّاعَةُ التَّاسِعَةُ" }],
  ["lesson-time", "السّاعَةُ العاشِرَةُ", { arabic: "السَّاعَةُ الْعَاشِرَةُ" }],
  // Compound ordinals are built on fatḥa (al-ḥādiyata, as the transliteration already says).
  ["lesson-time", "السّاعَةُ الحادِيَةُ عَشَرَةَ", { arabic: "السَّاعَةُ الْحَادِيَةَ عَشَرَةَ" }],
  ["lesson-time", "السّاعَةُ الثّانِيَةُ عَشَرَةَ", { arabic: "السَّاعَةُ الثَّانِيَةَ عَشَرَةَ" }],
];

/** Text fixes inside the Numbers grammar rules, applied to example lines.
 *  Each pattern only matches the uncorrected text, so re-running is a no-op. */
const NUMBERS_RULE_TEXT_FIXES: ReadonlyArray<readonly [from: RegExp, to: string]> = [
  [/ثَلَاثُمِائَةٌ/g, "ثَلَاثُمِائَةٍ"],
  [/\(not thalathatuiʾatun\)/g, "(not thalāthatu miʾatin)"],
  [/thalāthumiʾatun/g, "thalāthu-miʾatin"],
  // آلَاف is likewise the second term of an iḍāfa: thalāthatu ālāfin.
  [/ثَلَاثَةُ آلاف(?![\u064B-\u0652])/g, "ثَلَاثَةُ آلَافٍ"],
  [/thalāthatu ālāf(?!in)/g, "thalāthatu ālāfin"],
];

function vocabularyFormKey(lessonId: string, arabic: string): string {
  return `${lessonId}\u0000${foldForSearch(arabic)}`;
}

const VOCABULARY_FORM_CORRECTIONS_BY_KEY = new Map(
  VOCABULARY_FORM_CORRECTIONS.map(([lessonId, arabic, correction]) => [
    vocabularyFormKey(lessonId, arabic),
    correction,
  ]),
);

function fixRuleText(text: string): string {
  return NUMBERS_RULE_TEXT_FIXES.reduce((out, [from, to]) => out.replace(from, to), text);
}

/** Apply `VOCABULARY_FORM_CORRECTIONS` and `NUMBERS_RULE_TEXT_FIXES`. */
export function correctNumbersAndTime(content: SiteContent): SiteContent {
  return {
    ...content,
    vocab: content.vocab.map((entry) => {
      const correction = VOCABULARY_FORM_CORRECTIONS_BY_KEY.get(
        vocabularyFormKey(entry.lessonId, entry.arabic),
      );
      if (!correction) return entry;
      const arabic = correction.arabic ?? entry.arabic;
      return { ...entry, ...correction, arabic, arabicFolded: foldForSearch(arabic) };
    }),
    rules: content.rules.map((rule) => {
      if (rule.lessonId !== "lesson-numbers") return rule;
      return {
        ...rule,
        examples: rule.examples.map((example) => ({
          ...example,
          arabic: fixRuleText(example.arabic),
          ...(example.english !== undefined ? { english: fixRuleText(example.english) } : {}),
        })),
      };
    }),
  };
}

/**
 * Body Parts lists shoulder, arm and thigh under هٰذَا, though its own word list
 * has them as feminine. So do the classical sources: at-Tustarī's al-Mudhakkar
 * wa-l-muʾannath names all three as feminine (ذراع is sometimes masculine, but
 * feminine is the stronger usage). Each sentence moves to the هٰذِهِ table, in
 * front of the word that follows it down the body.
 */
const FEMININE_BODY_PARTS: ReadonlyArray<readonly [word: string, before: string]> = [
  ["كَتِفٌ", "يَدٌ"],
  ["ذِرَاعٌ", "يَدٌ"],
  ["فَخِذٌ", "رِجْلٌ"],
];

export function correctBodyPartDemonstratives(content: SiteContent): SiteContent {
  const table = (gender: string) => content.rules.find((r) => r.id === `lesson-body-parts__rule-table__${gender}`);
  const masculine = table("masculine");
  const feminine = table("feminine");
  if (!masculine || !feminine) return content;

  const isAbout = (word: string) => (example: { arabic: string }) =>
    foldForSearch(example.arabic).split(" ").at(-1) === foldForSearch(word);
  let kept = masculine.examples;
  const examples = [...feminine.examples];
  for (const [word, before] of FEMININE_BODY_PARTS) {
    const sentence = kept.find(isAbout(word));
    if (!sentence) continue;
    kept = kept.filter((example) => example !== sentence);
    if (examples.some(isAbout(word))) continue;
    const at = examples.findIndex(isAbout(before));
    examples.splice(at < 0 ? examples.length : at, 0, { ...sentence, arabic: `هٰذِهِ ${word}` });
  }
  return {
    ...content,
    rules: content.rules.map((rule) =>
      rule === masculine ? { ...rule, examples: kept } : rule === feminine ? { ...rule, examples } : rule,
    ),
  };
}

/** Verb-forms table column labels (from the parser) → card form labels, the
 *  same labels Level 2 verb cards use so quizzes can mix them. */
const VERB_TABLE_FORM_LABELS: ReadonlyArray<readonly [tableLabel: string, cardLabel: string]> = [
  ["Māḍī (Past)", "Past"],
  ["Muḍāriʿ (Present/Future)", "Present"],
  ["Amr (Command)", "Command"],
  ["Maṣdar", "Verbal noun"],
];

function verbIdPart(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036F]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

/** "write!" → "to write"; "remain! / stay!" → "to remain / stay". */
function meaningFromCommand(command: string): string {
  const bare = command.replace(/!/g, "").replace(/\s+/g, " ").trim();
  return bare ? `to ${bare}` : "";
}

/** The Level 2 verb card (if any) that teaches the same verb, matched on the present form. */
function findSharedVerbCard(present: string | undefined, cards: readonly VocabEntry[]): VocabEntry | undefined {
  if (!present) return undefined;
  const key = foldForSearch(present);
  return cards.find((card) => card.cardForms?.some((form) => foldForSearch(form.arabic) === key));
}

/**
 * Verbs whose Level 1 card was published before Level 2 taught them. They keep
 * their own ID, because saved progress is stored under it; `getStudyContent`
 * puts the card in the Level 2 deck as well.
 */
const VERBS_WITH_LEVEL_ONE_IDS = new Set(
  ["darasa", "allama", "fataha", "aghlaqa", "dakhala", "akhadha"].map(
    (verb) => `lesson-verbs-in-the-classroom__verb__${verb}`,
  ),
);

/**
 * A lesson whose words live only in a verb-forms table (Lesson 10, "Verbs in
 * the Classroom") would otherwise show "0 words" and be skipped by practice.
 * Give each table row one verb card holding all four forms. Lessons that
 * already have vocabulary are left alone.
 *
 * When Level 2 already has a card for the same verb (`sharedVerbCards`), the
 * new card takes that card's ID and wording, filling in any forms it lacks.
 * Learners then have one card per verb, and any progress they already made on
 * the Level 2 card counts here too.
 */
export function deriveVerbCardsForEmptyLessons(
  content: SiteContent,
  sharedVerbCards: readonly VocabEntry[] = [],
): SiteContent {
  const vocab = [...content.vocab];
  const added = new Map<string, string[]>();

  for (const lesson of content.lessons) {
    if (lesson.vocabIds.length > 0) continue;
    const verbRules = content.rules.filter(
      (rule) => rule.lessonId === lesson.id && rule.id.includes("__verb-forms__"),
    );
    const ids: string[] = [];
    for (const rule of verbRules) {
      for (const example of rule.examples) {
        const forms: CardForm[] = [];
        for (const [tableLabel, cardLabel] of VERB_TABLE_FORM_LABELS) {
          const part = example.parts?.find((candidate) => candidate.label === tableLabel);
          if (!part?.arabic) continue;
          const [pronunciation = "", english = ""] = (part.english ?? "").split(" — ");
          forms.push({ label: cardLabel, arabic: part.arabic, pronunciation, english });
        }
        const past = forms.find((form) => form.label === "Past");
        if (!past || !past.pronunciation) continue;
        const ownId = `${lesson.id}__verb__${verbIdPart(past.pronunciation)}`;
        const shared = VERBS_WITH_LEVEL_ONE_IDS.has(ownId)
          ? undefined
          : findSharedVerbCard(forms.find((form) => form.label === "Present")?.arabic, sharedVerbCards);
        const id = shared?.id ?? ownId;
        if (ids.includes(id)) continue;
        const command = forms.find((form) => form.label === "Command");
        const cardForms = shared?.cardForms
          ? [
              ...shared.cardForms,
              ...forms.filter((form) => !shared.cardForms!.some((own) => own.label === form.label)),
            ]
          : forms;
        const arabic = shared?.arabic ?? past.arabic;
        vocab.push({
          id,
          arabic,
          arabicFolded: foldForSearch(arabic),
          arabicSearchForms: cardForms.map((form) => foldForSearch(form.arabic)),
          pronunciation: shared?.pronunciation ?? past.pronunciation,
          english: shared?.english ?? ((command && meaningFromCommand(command.english)) || past.english),
          category: "Classroom verbs",
          subCategory: "Verb",
          isExtra: false,
          topicSlugs: [...rule.topicSlugs],
          lessonId: lesson.id,
          cardForms,
          ...(shared?.cardNotes?.length ? { cardNotes: [...shared.cardNotes] } : {}),
        });
        ids.push(id);
      }
    }
    if (ids.length > 0) added.set(lesson.id, ids);
  }

  if (added.size === 0) return content;
  const lessons = content.lessons.map((lesson) =>
    added.has(lesson.id) ? { ...lesson, vocabIds: [...added.get(lesson.id)!] } : lesson,
  );
  const topics = content.topics.map((topic) => {
    const extra = topic.lessonIds.reduce((n, id) => n + (added.get(id)?.length ?? 0), 0);
    return extra > 0 ? { ...topic, vocabCount: topic.vocabCount + extra } : topic;
  });
  return { ...content, vocab, lessons, topics };
}

const HIJRI_MONTH_GLOSSES: Record<number, string> = {
  1: "Muḥarram (1st Hijri month)",
  2: "Ṣafar (2nd Hijri month)",
  3: "Rabīʿ al-awwal (3rd Hijri month)",
  4: "Rabīʿ al-ākhir / Rabīʿ ath-thānī (4th Hijri month)",
  5: "Jumādā al-ūlā (5th Hijri month)",
  6: "Jumādā al-ākhirah / Jumādā ath-thāniyah (6th Hijri month)",
  7: "Rajab (7th Hijri month)",
  8: "Shaʿbān (8th Hijri month)",
  9: "Ramaḍān (9th Hijri month)",
  10: "Shawwāl (10th Hijri month)",
  11: "Dhū al-Qaʿdah (11th Hijri month)",
  12: "Dhū al-Ḥijjah (12th Hijri month)",
};

const MARKETPLACE_LESSON_ID = "lesson-the-marketplace-and-colours";
const MARKETPLACE_SLUG = "the-marketplace";
const COLOURS_LESSON_ID = "lesson-colours";
const COLOURS_SLUG = "colours";

const COLOURS_TITLE = "Colours";
const COLOURS_TITLE_ARABIC = "الْأَلْوَانُ";
const MARKETPLACE_TITLE = "The Marketplace";
const MARKETPLACE_TITLE_ARABIC = "السُّوقُ التِّجَارِيُّ";
const COLOUR_CATEGORIES = new Set(["Colours"]);
const COLOUR_DEMONSTRATIVE_CATEGORIES = new Set([
  "Singular (near)",
  "Singular (far)",
  "Dual (near)",
  "Dual (far)",
  "Plural (near)",
  "Plural (far)",
]);

function fixSpelling(s: string | undefined): string | undefined {
  if (!s) return s;
  return SPELLING_FIXES[s] ?? s;
}

function parseArabicMonthNumber(arabic: string): number | undefined {
  const match = arabic.match(/^\s*([\d\u0660-\u0669\u06F0-\u06F9]+)/u);
  if (!match) return undefined;
  const normalized = [...match[1]]
    .map((char) => {
      const code = char.charCodeAt(0);
      if (code >= 0x0660 && code <= 0x0669) return String(code - 0x0660);
      if (code >= 0x06f0 && code <= 0x06f9) return String(code - 0x06f0);
      return char;
    })
    .join("");
  const number = Number.parseInt(normalized, 10);
  return number >= 1 && number <= 12 ? number : undefined;
}

function isIslamicMonth(vocab: VocabEntry): boolean {
  return (
    vocab.lessonId === "lesson-islamic-and-gregorian-months" &&
    vocab.category.toLowerCase().includes("islamic")
  );
}

/**
 * Apply known spelling fixes from the source document. The Google Doc has a
 * handful of obvious typos in non-content metadata (continent codes etc.) that
 * we'd rather present cleanly without altering vocabulary itself.
 */
export function applySpellingFixes(content: SiteContent): SiteContent {
  return {
    ...content,
    vocab: content.vocab.map((v) => ({
      ...v,
      continent: fixSpelling(v.continent),
      subCategory: fixSpelling(v.subCategory),
    })),
  };
}

/**
 * Correct a small number of source-document forms that were regularised as
 * sound plurals even though standard Arabic uses established broken plurals.
 * Stable canonical IDs preserve existing learner progress when the source
 * document itself is corrected and the parser would otherwise generate a new
 * identity from the changed Arabic or transliteration.
 */
export function correctKnownVocabulary(content: SiteContent): SiteContent {
  const idRemaps = new Map<string, string>();
  const vocab = content.vocab.map((entry) => {
    const key = `${entry.lessonId}\u0000${entry.arabicFolded}`;
    const correction = KNOWN_VOCABULARY_CORRECTIONS[key];
    if (!correction) return entry;
    idRemaps.set(entry.id, correction.id);
    return {
      ...entry,
      ...correction,
      arabicFolded: foldForSearch(correction.arabic).replace(/\s*\/\s*/g, " "),
    };
  });

  return {
    ...content,
    vocab,
    lessons: content.lessons.map((lesson) => ({
      ...lesson,
      vocabIds: lesson.vocabIds.map((id) => idRemaps.get(id) ?? id),
    })),
  };
}

/**
 * Detect when many vocab entries within the same topic+category share an
 * identical long english text and lift that text into a topic-level note.
 *
 * The Google Doc (Hijri/Gregorian months) puts a single long explanation in a
 * rowspan'd cell across all 12 Hijri months; the parser flattens rowspans by
 * duplicating the cell text into every covered row, so every month entry ends
 * up with the same paragraph as its English translation. This post-pass makes
 * that paragraph appear once at the section level instead of on every card.
 */
export function dedupeLongRepeatedEnglish(content: SiteContent): SiteContent {
  const topicsBySlug = new Map<string, Topic>();
  for (const t of content.topics) {
    topicsBySlug.set(t.slug, { ...t, notes: t.notes ? [...t.notes] : [] });
  }

  // Group: topicSlug + category + english => entries
  const groups = new Map<string, VocabEntry[]>();
  for (const v of content.vocab) {
    if (!v.english || v.english.length < NOTE_MIN_CHARS) continue;
    for (const slug of v.topicSlugs) {
      const key = `${slug}\u0000${v.category}\u0000${v.english}`;
      const arr = groups.get(key);
      if (arr) arr.push(v);
      else groups.set(key, [v]);
    }
  }

  const liftIds = new Set<string>();
  const liftedNotePerTopic = new Map<string, Set<string>>();
  for (const [key, arr] of groups) {
    if (arr.length < NOTE_MIN_REPEATS) continue;
    const [slug, , note] = key.split("\u0000");
    const topic = topicsBySlug.get(slug);
    if (!topic) continue;
    const seen = liftedNotePerTopic.get(slug) ?? new Set<string>();
    if (!seen.has(note)) {
      topic.notes = topic.notes ?? [];
      topic.notes.push(note);
      seen.add(note);
      liftedNotePerTopic.set(slug, seen);
    }
    for (const v of arr) liftIds.add(`${slug}\u0000${v.id}\u0000${v.english}`);
  }

  const newVocab = content.vocab.map((v) => {
    const stripFromAnyTopic = v.topicSlugs.some((slug) =>
      liftIds.has(`${slug}\u0000${v.id}\u0000${v.english}`),
    );
    return stripFromAnyTopic ? { ...v, english: "" } : v;
  });

  return {
    ...content,
    topics: content.topics.map((t) => topicsBySlug.get(t.slug) ?? t),
    vocab: newVocab,
  };
}

export function fillIslamicMonthGlosses(content: SiteContent): SiteContent {
  return {
    ...content,
    vocab: content.vocab.map((vocab) => {
      if (!isIslamicMonth(vocab)) return vocab;
      const monthIndex = parseArabicMonthNumber(vocab.arabic) ?? vocab.monthIndex;
      if (!monthIndex) return vocab;
      return {
        ...vocab,
        english: vocab.english || HIJRI_MONTH_GLOSSES[monthIndex],
        monthIndex,
        monthSystem: "hijri",
      };
    }),
  };
}

function isColourVocab(vocab: VocabEntry): boolean {
  return (
    vocab.lessonId === MARKETPLACE_LESSON_ID &&
    (COLOUR_CATEGORIES.has(vocab.category) ||
      COLOUR_DEMONSTRATIVE_CATEGORIES.has(vocab.category))
  );
}

function moveToColoursVocab(vocab: VocabEntry): VocabEntry {
  const id = vocab.id.replace(MARKETPLACE_LESSON_ID, COLOURS_LESSON_ID);
  return {
    ...vocab,
    id,
    topicSlugs: [COLOURS_SLUG],
    lessonId: COLOURS_LESSON_ID,
  };
}

function slugPart(value: string): string {
  return value
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036F]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function combineColourDemonstratives(vocab: VocabEntry[]): VocabEntry[] {
  const grouped = new Map<string, VocabEntry[]>();
  for (const entry of vocab) {
    if (
      entry.lessonId === COLOURS_LESSON_ID &&
      COLOUR_DEMONSTRATIVE_CATEGORIES.has(entry.category)
    ) {
      const group = grouped.get(entry.category) ?? [];
      group.push(entry);
      grouped.set(entry.category, group);
    }
  }

  const combinedByCategory = new Map<string, VocabEntry>();
  for (const [category, entries] of grouped) {
    if (entries.length < 2) continue;
    const arabic = entries.map((entry) => entry.arabic).join(" / ");
    const pronunciation = entries
      .map((entry) => entry.pronunciation)
      .filter((value): value is string => Boolean(value))
      .join(" / ");
    const english = entries.map((entry) => entry.english).join(" / ");
    combinedByCategory.set(category, {
      ...entries[0],
      id: `${COLOURS_LESSON_ID}__${slugPart(category)}`,
      arabic,
      arabicFolded: foldForSearch(arabic).replace(/\s*\/\s*/g, " "),
      pronunciation: pronunciation || undefined,
      english,
      gender: "Both",
    });
  }

  return vocab.flatMap((entry) => {
    const combined = combinedByCategory.get(entry.category);
    if (!combined || entry.lessonId !== COLOURS_LESSON_ID) return [entry];
    return entry.id === grouped.get(entry.category)?.[0]?.id ? [combined] : [];
  });
}

function splitMarketplaceLesson(content: SiteContent): ContentTransformResult {
  const originalLesson = content.lessons.find((lesson) => lesson.id === MARKETPLACE_LESSON_ID);
  const originalTopic = content.topics.find((topic) => topic.slug === "the-marketplace-and-colours");
  if (!originalLesson || !originalTopic) {
    return { content, warnings: [] };
  }

  const marketplaceLesson: Lesson = {
    ...originalLesson,
    title: MARKETPLACE_TITLE,
    titleArabic: MARKETPLACE_TITLE_ARABIC,
    topicSlugs: [MARKETPLACE_SLUG],
    vocabIds: [],
    ruleIds: [],
    conversationIds: [],
  };
  const coloursLesson: Lesson = {
    id: COLOURS_LESSON_ID,
    number: "11b",
    title: COLOURS_TITLE,
    titleArabic: COLOURS_TITLE_ARABIC,
    topicSlugs: [COLOURS_SLUG],
    vocabIds: [],
    ruleIds: [],
    conversationIds: [],
  };

  let movedColourCount = 0;
  const mappedVocab = content.vocab.map((entry) => {
    if (isColourVocab(entry)) {
      const moved = moveToColoursVocab(entry);
      movedColourCount++;
      return moved;
    }
    if (entry.lessonId === MARKETPLACE_LESSON_ID) {
      return {
        ...entry,
        topicSlugs: [MARKETPLACE_SLUG],
      };
    }
    return entry;
  });
  const vocab = combineColourDemonstratives(mappedVocab);
  marketplaceLesson.vocabIds = vocab
    .filter((entry) => entry.lessonId === MARKETPLACE_LESSON_ID)
    .map((entry) => entry.id);
  coloursLesson.vocabIds = vocab
    .filter((entry) => entry.lessonId === COLOURS_LESSON_ID)
    .map((entry) => entry.id);

  const rules = content.rules.map((rule) => {
    if (rule.lessonId !== MARKETPLACE_LESSON_ID) return rule;
    marketplaceLesson.ruleIds.push(rule.id);
    return {
      ...rule,
      topicSlugs: [MARKETPLACE_SLUG],
    };
  });

  const conversations = content.conversations.map((conversation) => {
    if (conversation.lessonId !== MARKETPLACE_LESSON_ID) return conversation;
    marketplaceLesson.conversationIds.push(conversation.id);
    return {
      ...conversation,
      topicSlugs: [MARKETPLACE_SLUG],
    };
  });

  const lessons = content.lessons.flatMap((lesson) =>
    lesson.id === MARKETPLACE_LESSON_ID ? [marketplaceLesson, coloursLesson] : [lesson],
  );

  const marketplaceTopic: Topic = {
    ...originalTopic,
    slug: MARKETPLACE_SLUG,
    name: MARKETPLACE_TITLE,
    nameArabic: MARKETPLACE_TITLE_ARABIC,
    lessonIds: [MARKETPLACE_LESSON_ID],
    vocabCount: marketplaceLesson.vocabIds.length,
    ruleCount: marketplaceLesson.ruleIds.length,
    conversationCount: marketplaceLesson.conversationIds.length,
  };
  const coloursTopic: Topic = {
    ...originalTopic,
    slug: COLOURS_SLUG,
    name: COLOURS_TITLE,
    nameArabic: COLOURS_TITLE_ARABIC,
    order: originalTopic.order + 0.1,
    lessonIds: [COLOURS_LESSON_ID],
    vocabCount: coloursLesson.vocabIds.length,
    ruleCount: coloursLesson.ruleIds.length,
    conversationCount: coloursLesson.conversationIds.length,
    notes: originalTopic.notes ? [...originalTopic.notes] : [],
  };
  const topics = content.topics.flatMap((topic) =>
    topic.slug === originalTopic.slug ? [marketplaceTopic, coloursTopic] : [topic],
  );

  const warnings: string[] = [];
  if (movedColourCount === 0) {
    warnings.push("Lesson 11 split found no colour vocabulary to move.");
  }

  return {
    content: {
      ...content,
      lessons,
      topics,
      vocab,
      rules,
      conversations,
    },
    warnings,
  };
}

export function splitMarketplaceAndColours(content: SiteContent): ContentTransformResult {
  return splitMarketplaceLesson(content);
}

function correctConjugationCategory(conjugation: ConjugationEntry): ConjugationEntry {
  if (
    conjugation.category === "3rd person singular" &&
    conjugation.gender === "M" &&
    conjugation.english.trim().toLowerCase().startsWith("they ")
  ) {
    return {
      ...conjugation,
      id: conjugation.id.replace("__3rd-person-singular__", "__3rd-person-plural__"),
      category: "3rd person plural",
    };
  }
  return conjugation;
}

export function correctConjugationLabels(content: SiteContent): SiteContent {
  return {
    ...content,
    conjugations: content.conjugations.map(correctConjugationCategory),
  };
}

/* ---------- Level 1 house style (site audit 2.1–2.5) ---------- */

/**
 * Fully vowelled Arabic lesson titles. The source document has some titles
 * unvowelled or wrong (الرقم is "the digit", singular), so these win over it.
 */
const LESSON_TITLES_ARABIC: Record<string, string> = {
  "lesson-body-parts": "جِسْمُ الْإِنْسَانِ",
  "lesson-numbers": "الْأَعْدَادُ",
  "lesson-time": "السَّاعَةُ",
  "lesson-days-of-the-week": "أَيَّامُ الْأُسْبُوعِ",
  "lesson-islamic-and-gregorian-months": "الْأَشْهُرُ الْهِجْرِيَّةُ وَالْمِيلَادِيَّةُ",
  "lesson-entities": "الْكَائِنَاتُ",
  "lesson-getting-to-know-each-other": "التَّعَارُفُ",
  "lesson-verbs-in-the-classroom": "الْأَفْعَالُ فِي حُجْرَةِ الدِّرَاسَةِ",
};

/**
 * Transliteration slips against the house standard (ā/ī/ū, ʾ for hamza, never
 * "oo"/"aa" or a straight apostrophe), keyed by lesson and unvowelled Arabic
 * so they keep applying whether or not the source document is fixed. IDs are
 * left alone, so learner progress carries over.
 */
const TRANSLITERATION_CORRECTIONS: ReadonlyArray<readonly [lessonId: string, arabic: string, pronunciation: string]> = [
  ["lesson-entities", "بَرْسِيمٌ", "barsīm"],
  ["lesson-getting-to-know-each-other", "قَارَّةٌ", "qārrah"],
  ["lesson-getting-to-know-each-other", "قَارَّاتٌ", "qārrāt"],
  ["lesson-getting-to-know-each-other", "لِيبْيَا", "Lībyā"],
  ["lesson-nouns-in-the-classroom", "مِمْسَحَة / مَمَاسِح", "mimsaḥah / mamāsiḥ"],
  ["lesson-nouns-in-the-classroom", "خَرِيطَة / خَرَائِط", "kharīṭah / kharāʾiṭ"],
  ["lesson-the-marketplace-and-colours", "بَائِع / بَائِعُون", "bāʾiʿ / bāʾiʿūn"],
  ["lesson-the-marketplace-and-colours", "حَبَّة بَازِلَّاء / بَازِلَّاء", "ḥabbat bāzillāʾ / bāzillāʾ"],
];

const TRANSLITERATION_CORRECTIONS_BY_KEY = new Map(
  TRANSLITERATION_CORRECTIONS.map(([lessonId, arabic, pronunciation]) => [
    vocabularyFormKey(lessonId, arabic),
    pronunciation,
  ]),
);

/** "اللَّه / —": the source table's "no plural" dash, which would render on cards. */
const PLACEHOLDER_SEGMENT = /\s*\/\s*[—–-]\s*$/u;

function dropPlaceholder(text: string): string {
  return text.replace(PLACEHOLDER_SEGMENT, "").trim();
}

/** Glued words and typos in the source document's category labels. */
const LABEL_WORD_FIXES: ReadonlyArray<readonly [RegExp, string]> = [
  [/\bISLAMICMONTHS\b/i, "Islamic months"],
  [/\bGREGORIANMONTHS\b/i, "Gregorian months"],
  [/\bexcercise\b/i, "exercise"],
  [/\bidentites\b/i, "identities"],
];

/** Words that keep a capital inside a sentence-case label. */
const PROPER_NOUNS = /\b(islamic|gregorian|hijri|europe|asia|africa|oceania|north america|south america|america|qur['’]an|allah)\b/gi;

/**
 * "HUNDREDS(100 - 900)" → "Hundreds (100–900)", "CORE / INTERNAL" →
 * "Core / internal", "Household & Cleaning" → "Household & cleaning".
 */
export function tidyCategoryLabel(label: string): string {
  let out = label.trim();
  for (const [from, to] of LABEL_WORD_FIXES) out = out.replace(from, to);
  out = out
    .replace(/(\S)\(/g, "$1 (")
    .replace(/(\d)\s*[-–]\s*(\d)/g, "$1–$2")
    .replace(/\s+/g, " ")
    .toLowerCase()
    .replace(PROPER_NOUNS, (word) => word.replace(/(^|\s)(\p{L})/gu, (_m, sp: string, ch: string) => sp + ch.toUpperCase()));
  return out.charAt(0).toUpperCase() + out.slice(1);
}

const DAYS_TOPIC_SLUG = "days-of-the-week";
const DAYS_TIP =
  "The week starts on Sunday, and most day names are numbers: al-aḥad (Sunday) comes from aḥad, one; " +
  "al-ithnayn (Monday) from ithnān, two; ath-thulāthāʾ (Tuesday) from thalāthah, three; " +
  "al-arbiʿāʾ (Wednesday) from arbaʿah, four; al-khamīs (Thursday) from khamsah, five. " +
  "Friday, al-jumuʿah, is the day of gathering for the congregational prayer.";

/**
 * Level 1 house style, applied last so source-document drift can't bring the
 * old forms back:
 * - 2.1 transliteration slips and "/ —" placeholders;
 * - 2.2 vowelled Arabic lesson titles;
 * - 2.3 sukūn on the article's lām before a moon letter;
 * - 2.4 sentence-case category labels;
 * - 2.5 a tip on the Days page explaining that the week starts on Sunday.
 * IDs never change: they are learners' progress keys.
 */
export function applyLevelOneHouseStyle(content: SiteContent): SiteContent {
  const titleFor = (lessonId: string, current: string | undefined): string | undefined =>
    addArticleSukun(LESSON_TITLES_ARABIC[lessonId] ?? current ?? "") || current;
  const lessonById = new Map(content.lessons.map((lesson) => [lesson.id, lesson]));

  return {
    ...content,
    lessons: content.lessons.map((lesson) => ({
      ...lesson,
      titleArabic: titleFor(lesson.id, lesson.titleArabic),
    })),
    topics: content.topics.map((topic) => {
      const lessonId = topic.lessonIds[0];
      const lesson = lessonId ? lessonById.get(lessonId) : undefined;
      const nameArabic =
        lessonId && lesson && topic.nameArabic === lesson.titleArabic
          ? titleFor(lessonId, topic.nameArabic)
          : topic.nameArabic && addArticleSukun(topic.nameArabic);
      const notes =
        topic.slug === DAYS_TOPIC_SLUG && !(topic.notes ?? []).includes(DAYS_TIP)
          ? [DAYS_TIP, ...(topic.notes ?? [])]
          : topic.notes;
      return { ...topic, nameArabic, notes };
    }),
    vocab: content.vocab.map((entry) => {
      const pronunciation =
        TRANSLITERATION_CORRECTIONS_BY_KEY.get(vocabularyFormKey(entry.lessonId, entry.arabic)) ??
        entry.pronunciation;
      const arabic = addArticleSukun(dropPlaceholder(entry.arabic));
      return {
        ...entry,
        arabic,
        arabicFolded: dropPlaceholder(entry.arabicFolded),
        ...(pronunciation !== undefined ? { pronunciation: dropPlaceholder(pronunciation) } : {}),
        english: dropPlaceholder(entry.english),
        category: tidyCategoryLabel(entry.category),
        ...(entry.subCategory ? { subCategory: tidyCategoryLabel(entry.subCategory) } : {}),
        ...(entry.continent ? { continent: tidyCategoryLabel(entry.continent) } : {}),
      };
    }),
  };
}
