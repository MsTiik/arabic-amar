/**
 * Tashkīl normalisation shared by the content build and its tests.
 *
 * House rule (site audit 2.3): the lām of the definite article carries a
 * sukūn before a moon letter (الْقَمَر, not القَمَر). Before a sun letter it
 * stays bare, because the next letter takes the shadda (الشَّمْس).
 */

const SUKUN = "\u0652";
/** Moon letters, including the hamza seats. Bare alif is left out: in
 *  الاِثْنَيْن the article meets a hamzat al-waṣl and the lām takes a kasra. */
const MOON_LETTERS = "ءأإآبجحخعغفقكمهوي";
const HARAKAT = "\u064B-\u0652\u0670";

/**
 * An article: start of a word, optionally after a vowelled one-letter prefix
 * (وَ، فَ، بِ، كَ), then a bare alif and a lām with no mark of its own, then a
 * moon letter. A lām that already carries a vowel (الِاثْنَيْن) or a sukūn is
 * left alone, as is any lām before a sun letter (اللَّه، الشَّمْس).
 */
const ARTICLE_BEFORE_MOON = new RegExp(
  `(^|[\\s/(،«"])((?:[وفبك][\\u064E\\u0650])?)ال(?=[${MOON_LETTERS}])`,
  "gu",
);

const HAS_HARAKAH = new RegExp(`[${HARAKAT}]`, "u");

/**
 * Put a sukūn on the article's lām before a moon letter. Only vowelled text
 * is touched: an unvowelled string stays unvowelled rather than gaining one
 * stray mark.
 */
export function addArticleSukun(arabic: string): string {
  if (!arabic || !HAS_HARAKAH.test(arabic)) return arabic;
  return arabic.replace(ARTICLE_BEFORE_MOON, (_m, lead: string, prefix: string) => `${lead}${prefix}ال${SUKUN}`);
}

/** True when some article lām before a moon letter is missing its sukūn. */
export function hasBareArticleBeforeMoon(arabic: string): boolean {
  return addArticleSukun(arabic) !== arabic;
}
