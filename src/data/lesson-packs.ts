/**
 * Lesson packs: 8 to 12 words from one lesson, each with its own link
 * (/start/<slug>) that can be shared with the class one at a time.
 *
 * Packs only point at flashcards that already exist, so progress is shared
 * with every other deck. To add one: list its card ids here, then run
 * `npm run previews:build` to draw its link preview picture.
 */
export interface LessonPack {
  /** The address: /start/<slug>. Never change it once a link has been shared. */
  slug: string;
  title: string;
  /** Completes "Learn 10 Arabic words for …". */
  about: string;
  /** The Level 2 page these words are taught on. */
  topicSlug: string;
  /** Study card ids, in teaching order. */
  wordIds: readonly string[];
  /** The word on the link preview picture. */
  preview: { arabic: string; english: string };
}

const TOPIC = "family-jobs-and-study";
const card = (name: string) => `level-2-card__${TOPIC}__${name}`;

export const LESSON_PACKS: readonly LessonPack[] = [
  {
    slug: "family",
    title: "The family",
    about: "the family",
    topicSlug: TOPIC,
    wordIds: [
      card("usrah"),
      card("ab"),
      card("umm"),
      card("akh"),
      card("ukht"),
      card("tifl"),
      "level-2-card__verbs-pronouns-and-commands__rajul",
      "level-2-card__daily-actions-at-home__imraah",
      card("fard"),
    ],
    preview: { arabic: "أُسْرَة", english: "family" },
  },
  {
    slug: "jobs-1",
    title: "Jobs, part 1",
    about: "everyday jobs",
    topicSlug: TOPIC,
    wordIds: [
      card("tabib"),
      card("mumarrid"),
      card("saydaliyy"),
      "level-2-card__getting-to-know-each-other__muhandis-muhandisah",
      "level-2-card__verb__allama__muallim",
      "lesson-the-marketplace-and-colours__professions__محاسب__محاسبون__muhasib-muhasibun__accountant-accountants",
      card("saiq"),
      card("tajir"),
      card("khayyat"),
      "level-2-card__verb__amila__amil",
    ],
    preview: { arabic: "طَبِيب", english: "doctor" },
  },
  {
    slug: "jobs-2",
    title: "Jobs, part 2",
    about: "more jobs",
    topicSlug: TOPIC,
    wordIds: [
      card("qadin"),
      card("muhamin"),
      card("sahafiyy"),
      card("mutarjim"),
      card("diblumasiyy"),
      card("mubarmij"),
      "level-2-card__verb__allama__alim",
      card("ustadh"),
      card("muhaffiz"),
      card("amilu-nazafah"),
    ],
    preview: { arabic: "قَاضٍ", english: "judge" },
  },
];
