import { CURRICULUM_LEVELS } from "@/data/curriculum";
import { LESSON_PACKS } from "@/data/lesson-packs";
import { SURAHS } from "@/data/quran";
import { getSiteContent, grammarLessonSlug } from "@/lib/content";
import { lessonPackHref } from "@/lib/lesson-packs";
import { LEVEL_TWO_UNIT_SLUGS } from "@/lib/level-two-units";

const FIXED_PATHS = [
  "/",
  "/topics",
  "/read",
  "/read/alphabet",
  "/read/connecting-letters",
  "/read/harakat",
  "/read/madd",
  "/read/makharij",
  "/read/sun-moon",
  "/read/surahs",
  "/read/tajweed",
  "/vocabulary",
  "/vocabulary/names-of-allah",
  "/grammar",
  "/grammar/conjugations",
  "/grammar/masculine-and-feminine",
  "/grammar/plurals",
  "/grammar/pronouns",
  "/practice",
  "/practice/verb-families",
  "/about",
];

/** Every page worth finding in a search. Left out: /sync, /offline and /admin. */
export function getSitePaths(): string[] {
  const { topics, lessons } = getSiteContent();
  return [
    ...FIXED_PATHS,
    ...CURRICULUM_LEVELS.map((level) => `/levels/${level.slug}`),
    ...LEVEL_TWO_UNIT_SLUGS.map((unit) => `/levels/level-2/${unit}`),
    ...topics.map((topic) => `/topics/${topic.slug}`),
    ...lessons.filter((l) => l.ruleIds.length > 0).map((l) => `/grammar/lessons/${grammarLessonSlug(l)}`),
    ...SURAHS.map((surah) => `/read/surahs/${surah.number}`),
    ...LESSON_PACKS.map(lessonPackHref),
  ];
}
