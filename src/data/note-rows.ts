import type { NoteItem } from "@/data/level-two-lesson-notes";

const split = (text: string, by: string) => text.split(by).map((part) => part.trim());

function noteItem(text: string): NoteItem {
  const [arabic, transliteration, english, ...rest] = split(text, "|");
  if (!arabic || !transliteration || !english || rest.length) {
    throw new Error(`Lesson word is not "Arabic | transliteration | English": ${text}`);
  }
  return { arabic, transliteration, english };
}

/** Words or sentences written one per line as `Arabic | transliteration | English`. */
export function noteItems(text: string): NoteItem[] {
  return split(text.trim(), "\n").map(noteItem);
}

/** Table rows written one per line with `||` between cells; a cell without `|` is plain text. */
export function noteRows(text: string): (string | NoteItem)[][] {
  return split(text.trim(), "\n").map((row) => split(row, "||").map((cell) => (cell.includes("|") ? noteItem(cell) : cell)));
}
