import { describe, expect, test } from "vitest";

import { learnerBootstrapScript } from "../../src/lib/learner-status";
import { PROGRESS_STORAGE_KEY } from "../../src/lib/progress";
import { isReturningLearner } from "../../src/lib/whats-new";

function run(stored: string | null): string | undefined {
  const dataset: Record<string, string> = {};
  const localStorage = { getItem: (key: string) => (key === PROGRESS_STORAGE_KEY ? stored : null) };
  new Function("localStorage", "document", learnerBootstrapScript)(localStorage, {
    documentElement: { dataset },
  });
  return dataset.learner;
}

const base = { version: 1, words: {}, streak: { count: 0, lastDay: "" } };

describe("learnerBootstrapScript", () => {
  test("no saved progress is a first visit", () => expect(run(null)).toBe("new"));

  test.each([
    base,
    { ...base, words: { a: {} } },
    { ...base, streak: { count: 1, lastDay: "2026-12-01" } },
  ])("agrees with isReturningLearner %#", (progress) => {
    const expected = isReturningLearner(progress as never) ? "returning" : "new";
    expect(run(JSON.stringify(progress))).toBe(expected);
  });

  test("unreadable progress never throws", () => {
    expect(() => run("{broken")).not.toThrow();
  });
});
