import type { AudioReview } from "./audio";
import { audioManifestKey } from "./audio-keys";

/** Fewer than this and a listening deck isn't worth offering for a topic. */
export const MIN_LISTENING_WORDS = 6;

const letters = (text: string) =>
  audioManifestKey(text)
    .replace(/[إأآٱ]/g, "ا")
    .replace(/ى/g, "ي")
    .replace(/ة/g, "ه")
    .replace(/[^\u0621-\u064A]/g, "")
    .replace(/^ال/, "");

/** Works out content/audio-listening.json; run `npm run audio:listening` after adding recordings. */
export function findClearRecordings(
  keys: string[],
  review: AudioReview,
  heard: Record<string, { text: string } | undefined>,
): string[] {
  const checked = new Set([...review.verified, ...Object.keys(review.readings)]);
  return keys
    .filter((key) => {
      if (key in review.removed) return false;
      if (checked.has(key)) return true;
      const text = letters(heard[key]?.text ?? "");
      return text !== "" && [key, ...key.split("/")].some((part) => letters(part) === text);
    })
    .sort();
}
