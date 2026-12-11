import { afterEach, describe, expect, test } from "vitest";

import { localDateIso, recordStreakOn, regenFreezesOn, scheduleWord } from "../../src/lib/progress";
import type { UserProgress, WordProgress } from "../../src/lib/types";

const ORIGINAL_TZ = process.env.TZ;

afterEach(() => {
  process.env.TZ = ORIGINAL_TZ;
});

function makeProgress(streak: Partial<UserProgress["streak"]> = {}): UserProgress {
  return {
    version: 1,
    startedAt: "2025-01-01T00:00:00.000Z",
    streak: { count: 0, lastDay: "", freezesAvailable: 2, lastFreezeRegenAt: "2025-01-01", ...streak },
    daily: { goalCards: 20, today: { date: "2025-01-01", cardsSeen: 0, correct: 0 } },
    words: {},
    topics: {},
  };
}

function freshWord(): WordProgress {
  return {
    attempts: 0,
    correct: 0,
    streak: 0,
    mastery: 0,
    lastSeen: new Date(0).toISOString(),
    nextDue: new Date(0).toISOString(),
    intervalDays: 1,
    learningReps: 0,
  };
}

describe("localDateIso uses the learner's own calendar day", () => {
  test("Kuala Lumpur (UTC+8): 07:30 local is still today, not yesterday", () => {
    process.env.TZ = "Asia/Kuala_Lumpur";
    // 2025-03-10 07:30 in KL is 2025-03-09 23:30 UTC.
    expect(localDateIso(new Date("2025-03-09T23:30:00Z"))).toBe("2025-03-10");
  });

  test("New York (UTC-5): 21:00 local is not counted as tomorrow", () => {
    process.env.TZ = "America/New_York";
    // 2025-01-15 21:00 in New York is 2025-01-16 02:00 UTC.
    expect(localDateIso(new Date("2025-01-16T02:00:00Z"))).toBe("2025-01-15");
  });

  test("23:30 and 00:30 local land on consecutive days and bump the streak", () => {
    process.env.TZ = "America/New_York";
    const p = makeProgress();
    recordStreakOn(p, localDateIso(new Date("2025-01-16T04:30:00Z"))); // 23:30 on the 15th
    recordStreakOn(p, localDateIso(new Date("2025-01-16T05:30:00Z"))); // 00:30 on the 16th
    expect(p.streak.count).toBe(2);
    expect(p.streak.lastDay).toBe("2025-01-16");
  });

  test("a daylight-saving change does not break a streak", () => {
    process.env.TZ = "America/New_York";
    const p = makeProgress({ count: 4, lastDay: "2025-03-08" });
    recordStreakOn(p, "2025-03-09"); // clocks go forward this day
    recordStreakOn(p, "2025-03-10");
    expect(p.streak.count).toBe(6);
  });

  test("freeze regeneration date arithmetic is timezone-independent", () => {
    for (const tz of ["America/Los_Angeles", "Asia/Kuala_Lumpur", "UTC"]) {
      process.env.TZ = tz;
      const p = makeProgress({ freezesAvailable: 0, lastFreezeRegenAt: "2025-01-01" });
      regenFreezesOn(p, "2025-01-15");
      expect(p.streak.freezesAvailable).toBe(2);
      expect(p.streak.lastFreezeRegenAt).toBe("2025-01-15");
    }
  });
});

describe("scheduleWord counts 'same day' by local date", () => {
  test("two correct answers either side of local midnight are two learning days", () => {
    process.env.TZ = "Asia/Kuala_Lumpur";
    const w = freshWord();
    scheduleWord(w, true, new Date("2025-03-10T15:30:00Z")); // 23:30 KL, 10 March
    scheduleWord(w, true, new Date("2025-03-10T16:30:00Z")); // 00:30 KL, 11 March
    expect(w.learningReps).toBe(2);
    expect(w.lastCorrectDay).toBe("2025-03-11");
  });

  test("two correct answers in one local day (spanning UTC midnight) are one learning day", () => {
    process.env.TZ = "Asia/Kuala_Lumpur";
    const w = freshWord();
    scheduleWord(w, true, new Date("2025-03-09T23:30:00Z")); // 07:30 KL, 10 March
    scheduleWord(w, true, new Date("2025-03-10T01:00:00Z")); // 09:00 KL, 10 March
    expect(w.learningReps).toBe(1);
  });
});
