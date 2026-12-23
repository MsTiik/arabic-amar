import { afterEach, beforeEach, describe, expect, test, vi } from "vitest";

import { DEVICE_OWNER_KEY, __resetDeviceOwnerForTests, claimDevice, leaveDevice, ownsDevice } from "../../src/lib/device-owner";
import { readNamesPace } from "../../src/lib/names-of-allah";
import { setNamesPace } from "../../src/lib/names-pace";
import { PROGRESS_STORAGE_KEY, __resetProgressStoreForTests, currentProgress, defaultProgress, progressActions } from "../../src/lib/progress";
import { currentReadingResults, readingResultsActions } from "../../src/lib/reading-results";

const map = new Map<string, string>();
let full = false;
const localStorage = {
  get length() {
    return map.size;
  },
  key: (i: number) => [...map.keys()][i] ?? null,
  getItem: (k: string) => map.get(k) ?? null,
  setItem: (k: string, v: string) => {
    if (full) throw new Error("QuotaExceededError");
    map.set(k, v);
  },
};
const words = () => Object.keys(currentProgress().words).sort();
const practise = (id: string) => progressActions.recordAttempt(id, true);

beforeEach(() => {
  map.clear();
  full = false;
  vi.stubGlobal("window", { localStorage });
  __resetProgressStoreForTests();
  __resetDeviceOwnerForTests();
  readingResultsActions.replaceAll({});
  setNamesPace(3);
});
afterEach(() => vi.unstubAllGlobals());

describe("two people on one device", () => {
  test("practice done before signing in joins the first account", () => {
    practise("guest");
    expect(claimDevice("ana")).toBe(true);
    expect(words()).toEqual(["guest"]);
    expect(ownsDevice("ana")).toBe(true);
  });

  test("a second person starts with their own, and the first gets theirs back", () => {
    claimDevice("ana");
    practise("a1");
    readingResultsActions.mark("story", "q1", "right");
    setNamesPace(9);

    claimDevice("ben"); // straight over, with no sign-out in between
    expect(words()).toEqual([]);
    expect(currentReadingResults()).toEqual({});
    expect(readNamesPace(localStorage)).toBe(3);
    practise("b1");

    claimDevice("ana");
    expect(words()).toEqual(["a1"]);
    expect(currentReadingResults()).toEqual({ story: { q1: "right" } });
    expect(readNamesPace(localStorage)).toBe(9);

    claimDevice("ben");
    expect(words()).toEqual(["b1"]);
  });

  test("signing out puts progress away, so signed-out practice never lands on it", () => {
    claimDevice("ana");
    practise("a1");
    leaveDevice();
    expect(words()).toEqual([]);
    practise("b1");
    claimDevice("ben");
    expect(words()).toEqual(["b1"]);
    leaveDevice();
    claimDevice("ana");
    expect(words()).toEqual(["a1"]);
  });

  test("the same person's signed-out practice joins when they return", () => {
    claimDevice("ana");
    practise("a1");
    leaveDevice();
    practise("a2");
    claimDevice("ana");
    expect(words()).toEqual(["a1", "a2"]);
  });

  test("a guest's reset doesn't wipe the account that signs in next", () => {
    claimDevice("ana");
    practise("a1");
    leaveDevice();
    progressActions.reset();
    claimDevice("ana");
    expect(words()).toEqual(["a1"]);
    expect(currentProgress().resetAt).toBeUndefined();
  });

  test("an owner's own reset is kept", () => {
    claimDevice("ana");
    practise("a1");
    progressActions.reset();
    claimDevice("ana");
    expect(words()).toEqual([]);
    expect(currentProgress().resetAt).toBeTruthy();
  });

  test("picks up a switch another tab has already made", () => {
    claimDevice("ana");
    practise("a1");
    // The other tab signs Ben in; this one still has Ana's copy in memory.
    map.set(PROGRESS_STORAGE_KEY, JSON.stringify(defaultProgress()));
    map.set(DEVICE_OWNER_KEY, "ben");
    expect(ownsDevice("ana")).toBe(false);
    expect(claimDevice("ben")).toBe(false);
    expect(words()).toEqual([]);
  });

  test("full storage: signing out leaves progress in place, and a newcomer still starts clean", () => {
    claimDevice("ana");
    practise("a1");
    full = true;
    leaveDevice();
    expect(words()).toEqual(["a1"]);
    claimDevice("ben");
    expect(words()).toEqual([]);
    claimDevice("ana");
    expect(words()).toEqual(["a1"]);
  });
});
