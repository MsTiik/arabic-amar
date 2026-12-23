import { hasAudioForWord } from "./audio";
import { shuffle } from "./exercises";
import type { ExerciseQuestion, UserProgress, VocabEntry } from "./types";

/** Words met together before they are asked about. */
const GROUP_SIZE = 3;

/**
 * Shown to meet a word before it is asked about; never scored. The
 * pronunciation is in plain sight because many words have no recording yet.
 * Cards that pair a singular with its plural play the singular, and verb
 * cards list every form, since a quiz may ask about any of them.
 */
function introCard(word: VocabEntry, asked: ExerciseQuestion): ExerciseQuestion {
  // Before a listening question, the very recording it will ask about.
  const spoken = (asked.kind === "listening" && asked.audioArabic) || word.arabic.split(" / ")[0];
  const forms = word.cardForms ?? [];
  const details = [
    word.pronunciation && forms.length < 2 ? `Say it: ${word.pronunciation}` : "",
    asked.kind === "gender-quiz" ? (word.gender === "F" ? "Feminine" : "Masculine") : "",
  ].filter(Boolean);
  return {
    id: `${word.id}__intro`,
    kind: "flashcard",
    intro: true,
    wordId: word.id,
    prompt: word.english,
    promptArabic: word.arabic,
    audioArabic: spoken,
    showAudio: hasAudioForWord(spoken),
    ...(details.length > 0 ? { answerDetail: details.join(" · ") } : {}),
    ...(forms.length > 1 ? { answerForms: forms } : {}),
  };
}

/** Is this question about a word the learner has never answered? */
export function isNewWordQuestion(question: ExerciseQuestion, progress: UserProgress): boolean {
  return question.wordId !== undefined && isNewWord(question.wordId, progress);
}

/** Has the learner never answered this word? */
export function isNewWord(wordId: string, progress: UserProgress): boolean {
  return !progress.words[wordId];
}

/**
 * Put questions in threes, each three led by a card for every word in it the
 * learner hasn't started: meet up to three words, answer them, meet the next.
 */
export function teachFirst(
  questions: ExerciseQuestion[],
  vocab: VocabEntry[],
  progress: UserProgress,
): ExerciseQuestion[] {
  const byId = new Map(vocab.map((word) => [word.id, word]));
  const result: ExerciseQuestion[] = [];
  for (let start = 0; start < questions.length; start += GROUP_SIZE) {
    const group = questions.slice(start, start + GROUP_SIZE);
    for (const question of group) {
      const word = byId.get(question.wordId ?? "");
      if (word && isNewWordQuestion(question, progress)) result.push(introCard(word, question));
    }
    result.push(...shuffle(group, start + 5));
  }
  return result;
}
