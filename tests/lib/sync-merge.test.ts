import { describe, expect, it } from "vitest";

import { liveStreak, mergeProgress } from "@/lib/progress";
import { isDueToday } from "@/lib/srs";
import type { UserProgress, WordProgress } from "@/lib/types";

const word = (lastSeen: string): WordProgress => ({
  attempts: 1, correct: 1, streak: 1, mastery: 1, lastSeen, nextDue: lastSeen,
});
const progress = (over: Partial<UserProgress> = {}): UserProgress => ({
  version: 1,
  startedAt: "2026-06-01T00:00:00.000Z",
  streak: { count: 0, lastDay: "", freezesAvailable: 2, lastFreezeRegenAt: "2026-06-01" },
  daily: { goalCards: 20, today: { date: "2026-06-20", cardsSeen: 0, correct: 0 } },
  words: {},
  topics: {},
  ...over,
});
const streak = (count: number, lastDay: string, over = {}) =>
  progress({ streak: { count, lastDay, freezesAvailable: 2, lastFreezeRegenAt: lastDay, ...over } });
/** Merged both ways round: which device syncs first must not matter. */
function mergedStreak(a: UserProgress, b: UserProgress): number {
  const one = mergeProgress(a, b).streak.count;
  expect(mergeProgress(b, a).streak.count).toBe(one);
  return one;
}

describe("syncing two devices", () => {
  it("does not bring back a streak that was broken", () => {
    expect(mergedStreak(streak(30, "2026-06-01"), streak(1, "2026-06-20"))).toBe(1);
  });
  it("joins up a streak practised on two devices", () => {
    expect(mergedStreak(streak(5, "2026-06-19"), streak(1, "2026-06-20"))).toBe(6);
    expect(mergedStreak(streak(6, "2026-06-20"), streak(5, "2026-06-19"))).toBe(6);
  });
  it("counts a day off as saved, not practised", () => {
    const after = streak(6, "2026-06-20", { lastFreezeConsumedAt: "2026-06-20", freezesAvailable: 1 });
    expect(mergedStreak(after, streak(5, "2026-06-18"))).toBe(6);
    expect(mergeProgress(after, streak(5, "2026-06-18")).streak.freezesAvailable).toBe(1);
  });
  it("keeps the chosen goal when a new phone signs in with the default", () => {
    const chosen = progress({ daily: { ...progress().daily, goalCards: 40 } });
    expect(mergeProgress(progress(), chosen).daily.goalCards).toBe(40);
    expect(mergeProgress(chosen, progress()).daily.goalCards).toBe(40);
  });
  it("keeps the goal chosen last, even if that is the default", () => {
    const older = progress({ daily: { ...progress().daily, goalCards: 40, goalSetAt: "2026-06-10T00:00:00.000Z" } });
    const newer = progress({ daily: { ...progress().daily, goalSetAt: "2026-06-11T00:00:00.000Z" } });
    expect(mergeProgress(older, newer).daily.goalCards).toBe(20);
    expect(mergeProgress(newer, older).daily.goalCards).toBe(20);
  });
  it("lets a learner go back to words from all lessons", () => {
    const back = progress({ newWordSourceSetAt: "2026-06-12T00:00:00.000Z" });
    const old = progress({ newWordSource: "level-2" });
    expect(mergeProgress(back, old).newWordSource).toBeUndefined();
    expect(mergeProgress(old, back).newWordSource).toBeUndefined();
  });
  it("does not bring back words cleared by a reset, but keeps newer ones", () => {
    const reset = progress({ resetAt: "2026-06-15T12:00:00.000Z" });
    const other = progress({
      words: { old: word("2026-06-14T00:00:00.000Z"), after: word("2026-06-16T12:00:00.000Z") },
      streak: { count: 9, lastDay: "2026-06-16", freezesAvailable: 2 },
    });
    for (const merged of [mergeProgress(reset, other), mergeProgress(other, reset)]) {
      expect(Object.keys(merged.words)).toEqual(["after"]);
      expect(merged.streak.count).toBe(2);
      expect(merged.resetAt).toBe("2026-06-15T12:00:00.000Z");
    }
  });
});

describe("liveStreak", () => {
  it("shows a streak that can still be carried on, and nothing once it is lost", () => {
    expect(liveStreak(streak(12, "2026-06-20"), "2026-06-20")).toBe(12);
    expect(liveStreak(streak(12, "2026-06-20"), "2026-06-21")).toBe(12);
    expect(liveStreak(streak(12, "2026-06-20"), "2026-06-22")).toBe(12); // a saved day off covers it
    expect(liveStreak(streak(12, "2026-06-20", { freezesAvailable: 0 }), "2026-06-22")).toBe(0);
    expect(liveStreak(streak(12, "2026-06-20"), "2026-06-29")).toBe(0);
  });
});

describe("isDueToday", () => {
  it("goes by the day, not the hour", () => {
    const morning = new Date(2026, 5, 21, 8);
    expect(isDueToday(new Date(2026, 5, 21, 20).toISOString(), morning)).toBe(true);
    expect(isDueToday(new Date(2026, 5, 22, 0, 5).toISOString(), morning)).toBe(false);
    expect(isDueToday("nonsense", morning)).toBe(true);
  });
});
