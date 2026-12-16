import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
  PROGRESS_STORAGE_KEY,
  __resetProgressStoreForTests,
  localDateIso,
  progressActions,
} from "../../src/lib/progress";
import type { UserProgress } from "../../src/lib/types";

class MemoryStorage {
  map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null;
  }
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  setItem(k: string, v: string) {
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

let storage: MemoryStorage;

function saved(): UserProgress {
  return JSON.parse(storage.map.get(PROGRESS_STORAGE_KEY)!);
}

beforeEach(() => {
  vi.useFakeTimers();
  storage = new MemoryStorage();
  vi.stubGlobal("window", { localStorage: storage });
  __resetProgressStoreForTests();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("recordAttempt firstSeenDay", () => {
  test("is set on the first attempt and never changed", () => {
    vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
    const day1 = localDateIso();
    progressActions.recordAttempt("w1", true);
    vi.setSystemTime(new Date(2026, 11, 12, 12, 0, 0));
    progressActions.recordAttempt("w1", false);
    expect(saved().words.w1.firstSeenDay).toBe(day1);
    expect(saved().words.w1.attempts).toBe(2);
  });
});

describe("recordAttempt countInDaily", () => {
  test("false skips daily counters but updates the word", () => {
    vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
    progressActions.recordAttempt("w1", true, { dueReview: true, countInDaily: false });
    const p = saved();
    expect(p.daily.today.cardsSeen).toBe(0);
    expect(p.daily.today.correct).toBe(0);
    expect(p.daily.today.dueSeen ?? 0).toBe(0);
    expect(p.words.w1.attempts).toBe(1);
    expect(p.words.w1.correct).toBe(1);
  });

  test("defaults to counting", () => {
    vi.setSystemTime(new Date(2026, 11, 10, 12, 0, 0));
    progressActions.recordAttempt("w1", true, { dueReview: true });
    const p = saved();
    expect(p.daily.today.cardsSeen).toBe(1);
    expect(p.daily.today.correct).toBe(1);
    expect(p.daily.today.dueSeen).toBe(1);
  });
});
