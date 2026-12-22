import { describe, expect, test } from "vitest";

import type { UserProgress } from "../../src/lib/types";
import {
  isReturningLearner,
  markWhatsNewSeen,
  shouldShowWhatsNew,
  WHATS_NEW_ID,
  WHATS_NEW_STORAGE_KEY,
} from "../../src/lib/whats-new";

function emptyProgress(): UserProgress {
  return {
    version: 1,
    startedAt: "2026-01-01T00:00:00.000Z",
    streak: { count: 0, lastDay: "" },
    daily: { goalCards: 20, today: { date: "2026-12-11", cardsSeen: 0, correct: 0 } },
    words: {},
    topics: {},
  };
}

function returningProgress(): UserProgress {
  const p = emptyProgress();
  p.words["lesson-1__kitab"] = {
    attempts: 3,
    correct: 2,
    streak: 1,
    mastery: 1,
    lastSeen: "2026-12-01T10:00:00.000Z",
    nextDue: "2026-12-02T10:00:00.000Z",
  };
  return p;
}

function memoryStorage(initial: Record<string, string> = {}) {
  const store = new Map(Object.entries(initial));
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => void store.set(key, value),
    store,
  };
}

const throwingStorage = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("blocked");
  },
};

describe("isReturningLearner", () => {
  test("false for someone with no saved progress", () => {
    expect(isReturningLearner(emptyProgress())).toBe(false);
  });

  test("true once any word has progress", () => {
    expect(isReturningLearner(returningProgress())).toBe(true);
  });

  test("true when a practice day is recorded, even with no word records", () => {
    const p = emptyProgress();
    p.streak.lastDay = "2026-12-01";
    expect(isReturningLearner(p)).toBe(true);
  });
});

describe("shouldShowWhatsNew", () => {
  test("shows to a returning learner who has not seen it", () => {
    expect(
      shouldShowWhatsNew({ progress: returningProgress(), storage: memoryStorage(), pathname: "/" }),
    ).toBe(true);
  });

  test("never shows to a first-time visitor", () => {
    expect(
      shouldShowWhatsNew({ progress: emptyProgress(), storage: memoryStorage(), pathname: "/" }),
    ).toBe(false);
  });

  test("never shows to someone who started after the change went live", () => {
    const progress = { ...returningProgress(), startedAt: "2026-12-20T00:00:00.000Z" };
    expect(shouldShowWhatsNew({ progress, storage: memoryStorage(), pathname: "/" })).toBe(false);
  });

  test("does not show again once seen", () => {
    const storage = memoryStorage({ [WHATS_NEW_STORAGE_KEY]: WHATS_NEW_ID });
    expect(shouldShowWhatsNew({ progress: returningProgress(), storage, pathname: "/" })).toBe(false);
  });

  test("an older announcement id does not hide this one", () => {
    const storage = memoryStorage({ [WHATS_NEW_STORAGE_KEY]: "some-older-announcement" });
    expect(shouldShowWhatsNew({ progress: returningProgress(), storage, pathname: "/" })).toBe(true);
  });

  test.each(["/practice", "/vocabulary/names-of-allah", "/sync", "/admin/content"])(
    "stays out of the way on %s",
    (pathname) => {
      expect(
        shouldShowWhatsNew({ progress: returningProgress(), storage: memoryStorage(), pathname }),
      ).toBe(false);
    },
  );

  test("shows on other pages such as /vocabulary and /topics", () => {
    for (const pathname of ["/vocabulary", "/topics"]) {
      expect(
        shouldShowWhatsNew({ progress: returningProgress(), storage: memoryStorage(), pathname }),
      ).toBe(true);
    }
  });

  test("stays hidden when storage is blocked, so it cannot reappear on every page", () => {
    expect(
      shouldShowWhatsNew({ progress: returningProgress(), storage: throwingStorage, pathname: "/" }),
    ).toBe(false);
  });
});

describe("markWhatsNewSeen", () => {
  test("records this announcement so it is not shown again", () => {
    const storage = memoryStorage();
    markWhatsNewSeen(storage);
    expect(storage.store.get(WHATS_NEW_STORAGE_KEY)).toBe(WHATS_NEW_ID);
    expect(shouldShowWhatsNew({ progress: returningProgress(), storage, pathname: "/" })).toBe(false);
  });

  test("does not throw when storage is blocked", () => {
    expect(() => markWhatsNewSeen(throwingStorage)).not.toThrow();
  });
});

test("the pop-up never covers a shared lesson link", () => {
  const storage = memoryStorage();
  const progress = returningProgress();
  expect(shouldShowWhatsNew({ progress, storage, pathname: "/" })).toBe(true);
  expect(shouldShowWhatsNew({ progress, storage, pathname: "/start/family" })).toBe(false);
});
