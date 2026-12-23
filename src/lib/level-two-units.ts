import { LEVEL_TWO_LESSON_NOTES } from "@/data/level-two-lesson-notes";
import { LEVEL_TWO_VOCAB_THEMES } from "@/data/level-two-vocab-sets";

export type UnitSlug =
  | "marketplace-reading"
  | "khalids-house"
  | "khalids-house-rooms"
  | "masjid-al-haram"
  | "actions-in-context";

export interface UnitMeta {
  title: string;
  description: string;
  titleArabic?: string;
  parent?: { href: string; label: string };
}

export const UNIT_META: Record<UnitSlug, UnitMeta> = {
  "marketplace-reading": {
    title: "Ahmed goes shopping",
    description:
      "Read a short Arabic passage and explore each word without leaving the page.",
  },
  "khalids-house": {
    title: "Khalid’s house",
    description:
      "Read a short description of Khalid’s house, tap any word to check it, then answer eight questions about it.",
    parent: { href: "/levels/level-2/home-and-places", label: "Home and Places" },
  },
  "khalids-house-rooms": {
    title: "Naming every room and item in Khalid’s house",
    description:
      "Read a longer description of Khalid’s house, room by room, tap any word to check it, then learn nine useful phrases.",
    titleArabic: "بَيْتُ خالِدٍ ٢",
    parent: { href: "/levels/level-2/home-and-places", label: "Home and Places" },
  },
  "masjid-al-haram": {
    title: "The Sacred Mosque in Makkah",
    description:
      "Read a paragraph about al-Masjid al-Haram and Ahmad’s stay nearby, tap any word to check it, then work through four exercises: questions, matching, word order and corrections.",
    titleArabic: "الْمَسْجِدُ الْحَرَامُ",
    parent: { href: "/levels/level-2/home-and-places", label: "Home and Places" },
  },
  "actions-in-context": {
    title: "Action verbs in context",
    description:
      "Build a visual bank of useful present-tense verbs, then open examples only when you need them.",
  },
} as const;

/** Every page under /levels/level-2. */
export const LEVEL_TWO_UNIT_SLUGS: readonly string[] = [
  ...Object.keys(UNIT_META),
  ...LEVEL_TWO_VOCAB_THEMES.map((theme) => theme.slug),
  ...LEVEL_TWO_LESSON_NOTES.map((notes) => notes.slug),
];
