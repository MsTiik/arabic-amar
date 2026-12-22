import { readFileSync } from "node:fs";
import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { MERGED_CARD_IDS } from "../../src/lib/merged-cards";
import {
  PROGRESS_STORAGE_KEY,
  __resetProgressStoreForTests,
  mergeProgress,
  progressActions,
} from "../../src/lib/progress";
import { getStudyContent } from "../../src/lib/study-cards";
import type { SiteContent, UserProgress, WordProgress } from "../../src/lib/types";
import publishedIds from "../fixtures/published-card-ids.json";

const content = JSON.parse(readFileSync("content/content.json", "utf8")) as SiteContent;
const currentIds = new Set(getStudyContent(content).vocab.map((entry) => entry.id));

const OPEN_OLD = "level-2-card__action__open";
const OPEN = MERGED_CARD_IDS[OPEN_OLD];

const word = (overrides: Partial<WordProgress>): WordProgress => ({
  attempts: 5,
  correct: 5,
  streak: 5,
  mastery: 3,
  lastSeen: "2026-02-01T00:00:00.000Z",
  nextDue: "2026-03-01T00:00:00.000Z",
  ...overrides,
});
const progress = (words: UserProgress["words"]): UserProgress => ({
  version: 1,
  startedAt: "2026-01-01T00:00:00.000Z",
  streak: { count: 0, lastDay: "", freezesAvailable: 2, lastFreezeRegenAt: "2026-01-01" },
  daily: { goalCards: 20, today: { date: "2026-01-01", cardsSeen: 0, correct: 0 } },
  words,
  topics: {},
});

describe("published flashcards", () => {
  // Saved progress is stored under these IDs. If one has to go, rename it back
  // with KEPT_CARD_IDS or point it at the card that replaces it in MERGED_CARD_IDS.
  test("every published Level 2 card still exists or is merged into one that does", () => {
    const missing = publishedIds.filter((id) => !currentIds.has(MERGED_CARD_IDS[id] ?? id));
    expect(missing).toEqual([]);
  });

  test("merged cards are gone, and the cards they point to exist", () => {
    for (const [dropped, kept] of Object.entries(MERGED_CARD_IDS)) {
      expect(currentIds.has(dropped), dropped).toBe(false);
      expect(currentIds.has(kept), kept).toBe(true);
    }
  });
});

describe("progress on merged cards", () => {
  const store = new Map<string, string>();

  beforeEach(() => {
    store.clear();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => store.get(key) ?? null,
        setItem: (key: string, value: string) => void store.set(key, value),
      },
    });
    __resetProgressStoreForTests();
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    __resetProgressStoreForTests();
  });

  test("is carried over when saved progress is loaded", () => {
    store.set(PROGRESS_STORAGE_KEY, JSON.stringify(progress({ [OPEN_OLD]: word({}) })));
    progressActions.setDailyGoal(20);
    const saved = JSON.parse(store.get(PROGRESS_STORAGE_KEY)!) as UserProgress;
    expect(saved.words[OPEN]).toEqual(word({}));
    expect(saved.words[OPEN_OLD]).toEqual(word({}));
  });

  test("is carried over from the cloud", () => {
    expect(mergeProgress(progress({}), progress({ [OPEN_OLD]: word({}) })).words[OPEN]).toEqual(word({}));
  });

  test("never replaces newer progress, and repeating it changes nothing", () => {
    const newer = word({ mastery: 1, streak: 1, lastSeen: "2026-04-01T00:00:00.000Z" });
    const once = mergeProgress(progress({ [OPEN]: newer }), progress({ [OPEN_OLD]: word({}) }));
    expect(once.words[OPEN]).toEqual(newer);
    expect(mergeProgress(once, once).words).toEqual(once.words);
  });
});
