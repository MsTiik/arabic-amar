import { LESSON_PACKS, type LessonPack } from "@/data/lesson-packs";
import { hasAudioForWord } from "./audio";
import { makeMultipleChoiceDeck, shuffle } from "./exercises";
import { SITE_URL } from "./site";
import type { ExerciseDeck, ExerciseQuestion, UserProgress, VocabEntry } from "./types";

/** Words met together before they are asked about. */
const GROUP_SIZE = 3;

export function getLessonPack(slug: string): LessonPack | undefined {
  return LESSON_PACKS.find((pack) => pack.slug === slug);
}

export function lessonPacksForTopic(topicSlug: string): LessonPack[] {
  return LESSON_PACKS.filter((pack) => pack.topicSlug === topicSlug);
}

export function lessonPackHref(pack: Pick<LessonPack, "slug">): string {
  return `/start/${pack.slug}`;
}

/** The address someone passes on, tagged so visits from shares can be counted. */
export function lessonPackShareUrl(pack: Pick<LessonPack, "slug">): string {
  return `${SITE_URL}${lessonPackHref(pack)}?utm_source=share&utm_campaign=${pack.slug}`;
}

export function lessonPackPreviewImage(pack: Pick<LessonPack, "slug">): string {
  return `/previews/start-${pack.slug}.png`;
}

export function lessonPackDescription(pack: LessonPack): string {
  return `Learn ${pack.wordIds.length} Arabic words for ${pack.about} in about 3 minutes. Free, no sign-up.`;
}

export function lessonPackWords(pack: LessonPack, vocab: VocabEntry[]): VocabEntry[] {
  const byId = new Map(vocab.map((entry) => [entry.id, entry]));
  return pack.wordIds.flatMap((id) => byId.get(id) ?? []);
}

/**
 * Shown to meet a word before it is asked about; never scored. The
 * pronunciation is in plain sight because most of these words have no
 * recording yet. Cards that pair a singular with its plural play the singular.
 */
function introCard(word: VocabEntry): ExerciseQuestion {
  const spoken = word.arabic.split(" / ")[0];
  return {
    id: `${word.id}__intro`,
    kind: "flashcard",
    intro: true,
    wordId: word.id,
    prompt: word.english,
    promptArabic: word.arabic,
    audioArabic: spoken,
    showAudio: hasAudioForWord(spoken),
    answerDetail: word.pronunciation ? `Say it: ${word.pronunciation}` : undefined,
  };
}

/**
 * A pack as one session: meet three words, answer them, meet the next three.
 * Words the learner has already started skip their introduction. Wrong
 * answers come only from the pack, so near-synonyms elsewhere on the site
 * (a second word for "teacher") never turn up as a "wrong" right answer.
 */
export function buildLessonPackDeck(
  pack: LessonPack,
  words: VocabEntry[],
  progress: UserProgress,
): ExerciseDeck {
  const asked = makeMultipleChoiceDeck(words, words, "ar-to-en", { id: "", title: "" }).questions;
  const questions: ExerciseQuestion[] = [];
  for (let start = 0; start < words.length; start += GROUP_SIZE) {
    const end = start + GROUP_SIZE;
    questions.push(
      ...words
        .slice(start, end)
        .filter((word) => !progress.words[word.id])
        .map(introCard),
      ...shuffle(asked.slice(start, end), start + 5),
    );
  }
  return {
    id: `lesson-pack-${pack.slug}`,
    title: pack.title,
    lessonId: pack.slug,
    requeueMisses: true,
    questions,
  };
}

/** The next pack that still has words this learner hasn't started. */
export function nextLessonPack(slug: string, progress: UserProgress): LessonPack | undefined {
  const index = LESSON_PACKS.findIndex((pack) => pack.slug === slug);
  return LESSON_PACKS.slice(index + 1).find((pack) =>
    pack.wordIds.some((id) => !progress.words[id]),
  );
}
