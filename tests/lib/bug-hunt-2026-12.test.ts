import { afterEach, describe, expect, it, vi } from "vitest";

import { deviceStorage } from "@/lib/device-storage";
import { checkFillBlankAnswer, makeMultipleChoiceDeck, makeOrderingDeck, normalizeAnswers } from "@/lib/exercises";
import { getSiteContent } from "@/lib/content";
import { __resetProgressStoreForTests, currentProgress } from "@/lib/progress";
import { getStudyContent } from "@/lib/study-cards";

afterEach(() => vi.unstubAllGlobals());

describe("deviceStorage", () => {
  it("falls back to an empty store when the browser blocks storage", () => {
    vi.stubGlobal("window", {
      get localStorage() {
        throw new Error("SecurityError");
      },
    });
    expect(deviceStorage().getItem("anything")).toBeNull();
    expect(() => deviceStorage().setItem("a", "b")).not.toThrow();
  });
});

describe("typing the transliteration", () => {
  it("accepts the curly apostrophes a phone keyboard types", () => {
    const accepted = normalizeAnswers("muʿallim");
    expect(checkFillBlankAnswer("mu’allim", accepted)).toBe(true);
    expect(checkFillBlankAnswer("mu‘allim", accepted)).toBe(true);
    expect(checkFillBlankAnswer("mudarris", accepted)).toBe(false);
  });

  it("accepts phone-friendly spellings", () => {
    expect(checkFillBlankAnswer("as sa3atu al waahidah", normalizeAnswers("as-sāʿatu al-wāḥidah"))).toBe(true);
    expect(checkFillBlankAnswer("sifr", normalizeAnswers("ṣifr(un)"))).toBe(true);
    expect(checkFillBlankAnswer("sifrun", normalizeAnswers("ṣifr(un)"))).toBe(true);
    expect(checkFillBlankAnswer("kitab", normalizeAnswers("kitāb / kutub"))).toBe(true);
    expect(checkFillBlankAnswer("qalam", normalizeAnswers("qalamun"))).toBe(true);
  });

  it("does not accept half a word", () => {
    expect(checkFillBlankAnswer("lis", normalizeAnswers("lisān"))).toBe(false);
    expect(checkFillBlankAnswer("m", normalizeAnswers("min"))).toBe(false);
    expect(checkFillBlankAnswer("", normalizeAnswers("min"))).toBe(false);
  });

  it("accepts every word's own spelling, typed plainly", () => {
    for (const v of getSiteContent().vocab) {
      if (!v.pronunciation) continue;
      const plain = v.pronunciation.normalize("NFKD").replace(/[^a-zA-Z /]/g, "");
      expect(checkFillBlankAnswer(plain, normalizeAnswers(v.pronunciation)), v.pronunciation).toBe(true);
    }
  });
});

describe("quiz choices", () => {
  it("never offers a second choice that shares the right meaning", () => {
    const { vocab } = getStudyContent(getSiteContent());
    const parts = (text: string) => text.toLowerCase().split(/[/,;]/).map((p) => p.trim().replace(/^(an?|the|to) /, ""));
    for (let seed = 0; seed < 4; seed++) {
      for (const q of makeMultipleChoiceDeck(vocab, vocab, "ar-to-en", { id: "x", title: "x" }, seed).questions) {
        const right = q.options!.find((o) => o.id === q.correctAnswerId)!;
        const wrong = q.options!.filter((o) => o !== right);
        expect(wrong.some((o) => parts(o.text).some((p) => parts(right.text).includes(p))), q.id).toBe(false);
      }
    }
  });
});

describe("damaged progress", () => {
  it("repairs bad records instead of crashing", () => {
    const day = "2026-06-20";
    const raw = JSON.stringify({
      version: 1, startedAt: "x", streak: { count: null, lastDay: day }, topics: { a: null },
      daily: { goalCards: "lots", today: { date: day, cardsSeen: null, correct: 1 } },
      words: { bad: null, odd: { attempts: "2", nextDue: "?" }, fine: { attempts: 3, correct: 2, streak: 1, mastery: 1, lastSeen: "2026-06-20T00:00:00.000Z", nextDue: "2026-06-21T00:00:00.000Z" } },
    });
    vi.stubGlobal("window", { localStorage: { getItem: () => raw, setItem: () => {}, length: 0 } });
    __resetProgressStoreForTests();
    const p = currentProgress();
    __resetProgressStoreForTests();
    expect(Object.keys(p.words)).toEqual(["odd", "fine"]);
    expect(p.words.fine.attempts).toBe(3);
    expect(p.daily.goalCards).toBe(20);
    expect(p.streak.count).toBe(0);
  });
});

describe("ordering the days of the week", () => {
  it("asks about all seven days", () => {
    const vocab = getSiteContent().vocab.filter((v) => v.topicSlugs.includes("days-of-the-week"));
    const deck = makeOrderingDeck(vocab, { id: "d", title: "Days", orderBy: "weekdayIndex" });
    expect(deck.questions).toHaveLength(1);
    expect(deck.questions[0].correctOrder).toHaveLength(7);
  });
});
