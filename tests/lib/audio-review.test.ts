import { describe, expect, test } from "vitest";

import audioManifest from "../../content/audio-manifest.json";
import audioReview from "../../content/audio-review.json";
import {
  type AudioReview,
  getAudioForWord,
  recordingMatches,
} from "../../src/lib/audio";
import { audioManifestKey, coreVowelling, isVowelled } from "../../src/lib/audio-keys";
import { getSiteContent } from "../../src/lib/content";
import { getLevelTwoVocabularyEntries } from "../../src/lib/vocabulary-bank";

const review = audioReview as AudioReview;
const manifestKeys = new Set(Object.keys(audioManifest.entries));

/** Every Arabic string the site can ask a recording for: any `arabic` /
 *  `…Arabic` field in the built content, plus all Level 2 vocabulary. */
function siteArabicStrings(): string[] {
  const found = new Set<string>();
  const walk = (value: unknown, key = ""): void => {
    if (typeof value === "string") {
      if (/arabic$/i.test(key) && /[؀-ۿ]/.test(value)) found.add(value);
      return;
    }
    if (Array.isArray(value)) {
      for (const item of value) walk(item, key);
      return;
    }
    if (value && typeof value === "object") {
      for (const [k, v] of Object.entries(value)) walk(v, k);
    }
  };
  walk(getSiteContent());
  for (const entry of getLevelTwoVocabularyEntries()) found.add(entry.arabic);
  return [...found];
}

describe("coreVowelling", () => {
  test("ignores case endings, tanwīn, sukūn and spelling variants", () => {
    const same: Array<[string, string]> = [
      ["هَٰذَا", "هَذَا"],
      ["هٰذَا", "هَذَا"],
      ["لِلّٰهِ", "لِلَّهِ"],
      ["الحَمْدُ لِلَّهِ", "الْحَمْدُ لِلَّهِ"],
      ["كُرْسِيٌّ", "كُرْسِيّ"],
      ["وَاحِدُ", "وَاحِد"],
      ["لَٰكِنْ", "لَكِنْ"],
      ["اللَّه", "اللهُ"],
      ["اللّٰهِ", "اللهِ"],
      ["بِاللَّهِ", "بِاللهِ"],
    ];
    for (const [a, b] of same) expect(coreVowelling(a), `${a} / ${b}`).toBe(coreVowelling(b));
  });

  test("tells apart words that only share their letters", () => {
    const different: Array<[string, string]> = [
      ["كَتَبَ", "كُتُب"],
      ["دَرَسَ", "دَرْس"],
      ["رَجُل", "رِجْلٌ"],
      ["صَفَر", "صِفْرٌ"],
      ["مَنْ", "مِنْ"],
      ["لَهُ", "لِهِ"], // only the name of Allah drops its lām vowels
      ["اللَّه", "اللَّهُمَّ"],
    ];
    for (const [a, b] of different) expect(coreVowelling(a), `${a} / ${b}`).not.toBe(coreVowelling(b));
  });
});

describe("recordingMatches", () => {
  const policy: AudioReview = {
    version: 1,
    removed: { بيت: "poor quality" },
    readings: { كتب: { forms: ["كَتَبَ"] } },
    verified: [],
  };

  test("never plays a removed recording", () => {
    expect(recordingMatches("بيت", "بَيْت", policy)).toBe(false);
  });

  test("plays a pinned recording only for the reading it says", () => {
    expect(recordingMatches("كتب", "كَتَبَ", policy)).toBe(true);
    expect(recordingMatches("كتب", "كُتُبٌ", policy)).toBe(false);
    expect(recordingMatches("كتب", "كتب", policy)).toBe(true);
  });

  test("leaves unreviewed recordings alone", () => {
    expect(recordingMatches("قلم", "قَلَمٌ", policy)).toBe(true);
  });
});

describe("audio review policy", () => {
  test("only names recordings that exist", () => {
    for (const key of [
      ...Object.keys(review.removed),
      ...Object.keys(review.readings),
      ...review.verified,
    ]) {
      expect(manifestKeys.has(key), key).toBe(true);
    }
  });

  test("pinned readings are spellings of their recording's word", () => {
    for (const [key, { forms }] of Object.entries(review.readings)) {
      expect(forms.length, key).toBeGreaterThan(0);
      for (const form of forms) expect(audioManifestKey(form), form).toBe(key);
    }
  });

  // A recording found by bare letters can say a different word than the one
  // on screen (كتب: kataba "he wrote" vs kutub "books"). Any recording that
  // can play for differently vowelled words must be pinned to the reading
  // it actually says (or removed) in content/audio-review.json.
  test("no playable recording is shared by different words", () => {
    const readingsByKey = new Map<string, Set<string>>();
    for (const arabic of siteArabicStrings()) {
      if (!isVowelled(arabic) || !getAudioForWord(arabic)) continue;
      const key = audioManifestKey(arabic);
      if (!readingsByKey.has(key)) readingsByKey.set(key, new Set());
      readingsByKey.get(key)!.add(coreVowelling(arabic));
    }
    const ambiguous = [...readingsByKey]
      .filter(([, cores]) => cores.size > 1)
      .map(([key, cores]) => `${key}: ${[...cores].join(" | ")}`);
    expect(ambiguous).toEqual([]);
  });
});
