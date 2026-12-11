export function audioManifestKey(arabic: string): string {
  return arabic.replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "").trim();
}

const SHADDA = "\u0651";
const ALIF = "ا";
const FATHA = "\u064E";
const IMPLIED_BEFORE: Record<string, string> = {
  "ا": FATHA,
  "ى": FATHA,
  "ي": "\u0650",
  "و": "\u064F",
};
// Marks that never change which word is meant: tanwīn, sukūn (and its
// Qur'anic forms) and small Qur'anic annotation signs.
const NEUTRAL_MARKS = /[\u064B-\u064D\u0652\u06D6-\u06ED]/g;
const ANY_MARK = /[\u064B-\u065F\u0670\u06D6-\u06ED]/;

/**
 * The vowelling that tells words apart, ignoring what does not: tanwīn,
 * sukūn, the case vowel at the end of each word, and spelling variants like
 * هَٰذَا / هَذَا. Two spellings with the same core are the same word as far as a
 * recording of it is concerned; كَتَبَ (kataba) and كُتُب (kutub) are not.
 */
export function coreVowelling(arabic: string): string {
  const words = arabic
    .replace(NEUTRAL_MARKS, "")
    // The dagger alif is a long a: هَٰذَا / هَذَا, لِلّٰهِ / لِلَّهِ.
    .replace(/\u0670/g, FATHA)
    .trim()
    .split(/\s+/);
  return words
    .map((word) => {
      // Group each letter with its marks (deduplicated, sorted) so mark
      // order and doubled marks do not matter.
      const clusters: string[] = [];
      for (const ch of word) {
        if (ANY_MARK.test(ch) && clusters.length > 0) {
          clusters[clusters.length - 1] += ch;
        } else {
          clusters.push(ch);
        }
      }
      const canonical = clusters.map((c, i) => {
        const base = c[0];
        let marks = [...new Set(c.slice(1))];
        // A short vowel before its own long letter is implied, so spellings
        // that write or omit it are the same word: ثَمَانِيَة / ثَمانِيَة,
        // سَرِير / سَرير. The vowel on a word-initial plain alif (hamzat
        // al-waṣl, اِثْنَان) is likewise optional.
        const next = clusters[i + 1]?.[0];
        const implied = next ? IMPLIED_BEFORE[next] : undefined;
        if (implied) marks = marks.filter((m) => m !== implied);
        if (i === 0 && base === ALIF) marks = [];
        return base + marks.sort().join("");
      });
      // Drop the final (case) vowel but keep a final shadda: كُرْسِيّ.
      const last = canonical.length - 1;
      if (last >= 0) {
        const base = canonical[last][0];
        const shadda = canonical[last].includes(SHADDA) ? SHADDA : "";
        canonical[last] = base + shadda;
      }
      // The name of Allah (اللَّه، لِلَّهِ، بِاللهِ) is one word however much of
      // its vowelling is written: the shadda and fatḥa on its last lām are
      // often left out (اللهُ).
      const bare = clusters.map((c) => c[0]).join("");
      if (ALLAH_WORD.test(bare)) {
        canonical[canonical.length - 2] = canonical[canonical.length - 2][0];
      }
      return canonical.join("");
    })
    .join(" ");
}

/** Bare letters of the name of Allah, with or without ال or a one-letter prefix. */
const ALLAH_WORD = /^[وفبتك]?(?:ال|ل)له$/;

/** True when the text carries any vowel marks at all. */
export function isVowelled(arabic: string): boolean {
  return ANY_MARK.test(arabic);
}
