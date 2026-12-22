import { CURRICULUM_LEVELS, type CurriculumLevelSlug } from "@/data/curriculum";
import { getStudyContent } from "@/lib/study-cards";
import type { SiteContent } from "@/lib/types";

export interface CourseStats {
  /** Words you can practise: every Level 1 and Level 2 card, each counted once. */
  words: number;
  /** Those same words split by level. A word taught in both counts for Level 1. */
  wordIdsByLevel: Record<CurriculumLevelSlug, string[]>;
  levelOneLessons: number;
  levelTwoTopics: number;
}

/**
 * The one source for "how many words and lessons are there", so pages can't
 * disagree. The vocabulary page lists more than this: it also has every plural,
 * verb form and story word, and calls them entries.
 */
export function getCourseStats(base: SiteContent): CourseStats {
  const levelOneIds = new Set(base.vocab.filter((entry) => !entry.isExtra).map((entry) => entry.id));
  const words = getStudyContent(base).vocab.filter((entry) => !entry.isExtra);
  const level = (slug: CurriculumLevelSlug) => CURRICULUM_LEVELS.find((entry) => entry.slug === slug);
  return {
    words: words.length,
    wordIdsByLevel: {
      "level-1": words.filter((entry) => levelOneIds.has(entry.id)).map((entry) => entry.id),
      "level-2": words.filter((entry) => !levelOneIds.has(entry.id)).map((entry) => entry.id),
    },
    levelOneLessons: level("level-1")?.topicSlugs.length ?? 0,
    levelTwoTopics: level("level-2")?.units?.length ?? 0,
  };
}
