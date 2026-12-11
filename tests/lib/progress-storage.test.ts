import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import {
  CORRUPT_PROGRESS_KEY_PREFIX,
  PROGRESS_STORAGE_KEY,
  __resetProgressStoreForTests,
  progressActions,
} from "../../src/lib/progress";

class MemoryStorage {
  map = new Map<string, string>();
  failWrites = false;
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
    if (this.failWrites) throw new DOMException("Quota exceeded", "QuotaExceededError");
    this.map.set(k, v);
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
}

let storage: MemoryStorage;

beforeEach(() => {
  storage = new MemoryStorage();
  vi.stubGlobal("window", { localStorage: storage });
  __resetProgressStoreForTests();
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function backups(): string[] {
  return [...storage.map.keys()].filter((k) => k.startsWith(CORRUPT_PROGRESS_KEY_PREFIX));
}

describe("progress storage safety", () => {
  test("a corrupt record is backed up before being replaced", () => {
    storage.map.set(PROGRESS_STORAGE_KEY, "{not json");
    progressActions.recordAttempt("w1", true);
    expect(backups()).toHaveLength(1);
    expect(storage.map.get(backups()[0])).toBe("{not json");
    expect(JSON.parse(storage.map.get(PROGRESS_STORAGE_KEY)!).words.w1.attempts).toBe(1);
  });

  test("a record with an unknown version is backed up, not silently dropped", () => {
    const future = JSON.stringify({ version: 2, words: { a: {} } });
    storage.map.set(PROGRESS_STORAGE_KEY, future);
    progressActions.recordAttempt("w1", true);
    expect(backups().map((k) => storage.map.get(k))).toEqual([future]);
  });

  test("if the backup cannot be written, the original record is left untouched", () => {
    storage.map.set(PROGRESS_STORAGE_KEY, "{not json");
    storage.failWrites = true;
    progressActions.recordAttempt("w1", true);
    storage.failWrites = false;
    progressActions.recordAttempt("w2", true);
    expect(storage.map.get(PROGRESS_STORAGE_KEY)).toBe("{not json");
  });

  test("a throwing setItem does not crash the click handler", () => {
    storage.failWrites = true;
    expect(() => progressActions.recordAttempt("w1", true)).not.toThrow();
  });

  test("a valid record loads and keeps its words", () => {
    progressActions.recordAttempt("w1", true);
    __resetProgressStoreForTests();
    progressActions.recordAttempt("w2", false);
    const saved = JSON.parse(storage.map.get(PROGRESS_STORAGE_KEY)!);
    expect(Object.keys(saved.words).sort()).toEqual(["w1", "w2"]);
    expect(backups()).toHaveLength(0);
  });
});
