// Level 2 cards that were published as a second card for a verb Level 1 already
// had. Each verb now has one card, so progress saved on the second one is
// carried over to it. Dropped ID to the ID that stays.
export const MERGED_CARD_IDS: Readonly<Record<string, string>> = {
  "level-2-card__action__open": "lesson-verbs-in-the-classroom__verb__fataha",
  "level-2-card__action__close": "lesson-verbs-in-the-classroom__verb__aghlaqa",
  "level-2-card__action__enter": "lesson-verbs-in-the-classroom__verb__dakhala",
  "level-2-card__action__take": "lesson-verbs-in-the-classroom__verb__akhadha",
  "level-2-card__action__teach": "lesson-verbs-in-the-classroom__verb__allama",
  "level-2-card__grammar__masculine-and-feminine__verb-study": "lesson-verbs-in-the-classroom__verb__darasa",
};
