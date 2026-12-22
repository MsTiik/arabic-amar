import type {
  LevelTwoReadingSentence,
  LevelTwoReadingToken,
  LevelTwoReadingTokenKind,
} from "@/data/level-two-lessons";

const KINDS: Record<string, LevelTwoReadingTokenKind> = { v: "verb", n: "noun", a: "adjective", c: "connector" };
const LATIN: Record<string, string> = { "،": ",", "؟": "?", "؛": ";", "»": "”", "«": "“" };
const latin = (marks: string) => marks.replace(/[،؟؛«»]/g, (mark) => LATIN[mark]);

/**
 * Words written one per row as `Arabic | transliteration | English | kind`,
 * where kind is v(erb), n(oun), a(djective) or c(onnector). Punctuation
 * touching the Arabic word is split off, so it is shown but not looked up.
 */
export function readingTokens(rows: string): LevelTwoReadingToken[] {
  return rows
    .trim()
    .split("\n")
    .map((row) => {
      const [written, transliteration, english, kind] = row.split("|").map((cell) => cell.trim());
      const parts = /^([«(]*)(.*?)([.،؟؛:!»)]*)$/.exec(written ?? "");
      if (!parts || !transliteration || !english || !KINDS[kind ?? ""]) {
        throw new Error(`Reading word is not "Arabic | transliteration | English | kind": ${row}`);
      }
      const [, before, arabic, after] = parts;
      return {
        arabic,
        transliteration,
        english,
        kind: KINDS[kind],
        ...(before ? { punctuationBefore: before } : {}),
        ...(after ? { punctuationAfter: after } : {}),
      };
    });
}

/** A sentence whose transliteration is its words' transliterations, so the two always agree. */
export function readingLine(id: string, english: string, rows: string): LevelTwoReadingSentence {
  const tokens = readingTokens(rows);
  const transliteration = tokens
    .map((token) => `${latin(token.punctuationBefore ?? "")}${token.transliteration}${latin(token.punctuationAfter ?? "")}`)
    .join(" ");
  return { id, english, transliteration, tokens };
}
