import { describe, expect, test } from "vitest";

import qaReport from "../../content/content-qa.json";
import { NAMES_OF_ALLAH } from "../../src/data/names-of-allah";
import { getSiteContent } from "../../src/lib/content";
import { createContentQaReport, hasPlaceholder, hasTranslitSlip } from "../../src/lib/content-qa";
import { makeOrderingDeck } from "../../src/lib/exercises";
import { applyLevelOneHouseStyle, tidyCategoryLabel } from "../../src/lib/post-process";
import { addArticleSukun, hasBareArticleBeforeMoon } from "../../src/lib/tashkeel";
import type { SiteContent, VocabEntry } from "../../src/lib/types";

const content = getSiteContent();
const STYLE_CODES = ["translit-style", "placeholder-text", "article-without-sukun", "raw-category-labels"];

function vocab(overrides: Partial<VocabEntry>): VocabEntry {
  return {
    id: "fixed-id",
    arabic: "بَرْسِيمٌ",
    arabicFolded: "برسيم",
    pronunciation: "barseem",
    english: "alfalfa",
    category: "PLANTS",
    isExtra: false,
    topicSlugs: ["entities"],
    lessonId: "lesson-entities",
    ...overrides,
  };
}

function siteContent(entries: VocabEntry[], extra: Partial<SiteContent> = {}): SiteContent {
  return {
    lessons: [],
    topics: [],
    vocab: entries,
    rules: [],
    conversations: [],
    pronouns: [],
    conjugations: [],
    pluralForms: [],
    grammarIntros: [],
    source: { name: "Test", docUrl: "https://example.com" },
    fetchedAt: "2026-01-01T00:00:00.000Z",
    ...extra,
  } as SiteContent;
}

describe("addArticleSukun (2.3)", () => {
  test.each([
    ["القَمَر", "الْقَمَر"],
    ["اليَابَانُ", "الْيَابَانُ"],
    ["الأَحَد", "الْأَحَد"],
    ["وَالمِيلَادِيَّةُ", "وَالْمِيلَادِيَّةُ"],
    ["رَبِيع الآخِر / الثَّانِي", "رَبِيع الْآخِر / الثَّانِي"],
  ])("adds the sukūn before a moon letter: %s", (before, after) => {
    expect(addArticleSukun(before)).toBe(after);
  });

  test.each([
    ["sun letter", "الشَّمْس"],
    ["the name of Allah", "اللَّه"],
    ["hamzat al-waṣl", "الاِثْنَيْن"],
    ["already has a sukūn", "الْقَمَر"],
    ["unvowelled text", "القمر"],
    ["lām inside a word", "مَالِك"],
  ])("leaves %s alone", (_why, text) => {
    expect(addArticleSukun(text)).toBe(text);
  });
});

describe("tidyCategoryLabel (2.4)", () => {
  test.each([
    ["ZERO(0)", "Zero (0)"],
    ["HUNDREDS(100 - 900)", "Hundreds (100–900)"],
    ["UNITS (1 - 9)", "Units (1–9)"],
    ["HEAD", "Head"],
    ["CORE / INTERNAL", "Core / internal"],
    ["ISLAMICMONTHS", "Islamic months"],
    ["GREGORIANMONTHS", "Gregorian months"],
    ["COMMON TERMS IN EXCERCISE BOOKS AND QUESTIONS", "Common terms in exercise books and questions"],
    ["Islamic Identites", "Islamic identities"],
    ["NORTH AMERICA", "North America"],
    ["Singular (near)", "Singular (near)"],
  ])("%s → %s", (before, after) => {
    expect(tidyCategoryLabel(before)).toBe(after);
  });

  test("is idempotent", () => {
    for (const label of new Set(content.vocab.map((v) => v.category))) {
      expect(tidyCategoryLabel(label)).toBe(label);
    }
  });
});

describe("applyLevelOneHouseStyle", () => {
  test("fixes transliteration slips and placeholders without changing IDs", () => {
    const out = applyLevelOneHouseStyle(
      siteContent([
        vocab({}),
        vocab({
          id: "allah-id",
          arabic: "اللَّه / —",
          arabicFolded: "الله / —",
          pronunciation: "Allāh",
          english: "Allah / God / —",
          category: "Islamic Identites",
          lessonId: "lesson-command-verbs-in-the-qur-an",
        }),
      ]),
    );
    expect(out.vocab.map((v) => v.id)).toEqual(["fixed-id", "allah-id"]);
    expect(out.vocab[0]).toMatchObject({ pronunciation: "barsīm", category: "Plants" });
    expect(out.vocab[1]).toMatchObject({
      arabic: "اللَّه",
      arabicFolded: "الله",
      english: "Allah / God",
      category: "Islamic identities",
    });
  });

  test("vowels the Arabic lesson titles and adds the weekday tip once", () => {
    const lesson = { id: "lesson-numbers", number: "2", title: "Numbers", titleArabic: "الرقم" };
    const days = {
      slug: "days-of-the-week",
      name: "Days of the Week",
      nameArabic: "أَيَّامُ الأُسْبُوعِ",
      lessonIds: ["lesson-days-of-the-week"],
    };
    const once = applyLevelOneHouseStyle(
      siteContent([], { lessons: [lesson], topics: [days] } as unknown as Partial<SiteContent>),
    );
    const twice = applyLevelOneHouseStyle(once);
    expect(twice.lessons[0].titleArabic).toBe("الْأَعْدَادُ");
    expect(twice.topics[0].nameArabic).toBe("أَيَّامُ الْأُسْبُوعِ");
    expect(twice.topics[0].notes).toHaveLength(1);
    expect(twice.topics[0].notes?.[0]).toMatch(/starts on Sunday/);
  });
});

describe("content QA rules (2.1)", () => {
  test("flags doubled vowels, apostrophes and placeholders", () => {
    expect(hasTranslitSlip("qaarrah")).toBe(true);
    expect(hasTranslitSlip("barseem")).toBe(true);
    expect(hasTranslitSlip("kharā’iṭ")).toBe(true);
    expect(hasTranslitSlip("bā'iʿ")).toBe(true);
    expect(hasTranslitSlip("kharāʾiṭ")).toBe(false);
    expect(hasPlaceholder("Allah / God / —")).toBe(true);
    expect(hasPlaceholder("—")).toBe(true);
    expect(hasPlaceholder("excuse me / you’re welcome")).toBe(false);
    expect(hasPlaceholder("one — two")).toBe(false);
  });

  test("the QA report raises them", () => {
    const report = createContentQaReport(
      siteContent([vocab({ pronunciation: "qaarrah", english: "continent / —", category: "HEAD" })]),
    );
    const codes = report.issues.map((issue) => issue.code);
    expect(codes).toEqual(expect.arrayContaining(["translit-style", "placeholder-text", "raw-category-labels"]));
  });

  test("the built content has no house-style issues", () => {
    const fresh = createContentQaReport(content).issues.filter((issue) => STYLE_CODES.includes(issue.code));
    expect(fresh).toEqual([]);
    expect(qaReport.issues.filter((issue) => STYLE_CODES.includes(issue.code))).toEqual([]);
  });

  test("every Arabic lesson title is vowelled (2.2)", () => {
    for (const lesson of content.lessons) {
      expect(lesson.titleArabic, lesson.id).toMatch(/[\u064B-\u0652]/);
      expect(hasBareArticleBeforeMoon(lesson.titleArabic ?? ""), lesson.id).toBe(false);
    }
  });
});

describe("days of the week (2.5)", () => {
  test("the ordering exercise starts on Sunday", () => {
    const days = content.vocab.filter((v) => v.weekdayIndex !== undefined);
    const deck = makeOrderingDeck(days, { id: "d", title: "d", orderBy: "weekdayIndex" });
    const question = deck.questions[0];
    expect(question.prompt).toMatch(/starting from Sunday/);
    const first = days.find((v) => `opt-${v.id}` === question.correctOrder?.[0]);
    expect(first?.english).toBe("Sunday");
  });

  test("the Days page explains the number roots", () => {
    const notes = content.topics.find((t) => t.slug === "days-of-the-week")?.notes ?? [];
    expect(notes.join(" ")).toMatch(/aḥad, one/);
  });
});

describe("Names of Allah (2.6)", () => {
  test("uses the article sukūn and standard transliteration", () => {
    for (const name of NAMES_OF_ALLAH) {
      expect(hasBareArticleBeforeMoon(name.arabic), name.id).toBe(false);
      expect(hasTranslitSlip(name.transliteration), name.id).toBe(false);
    }
    const byId = new Map(NAMES_OF_ALLAH.map((name) => [name.id, name]));
    expect(byId.get("malik-ul-mulk")?.transliteration).toBe("Māliku l-Mulk");
    expect(byId.get("dhul-jalali-wal-ikram")?.transliteration).toBe("Dhū l-Jalāli wa-l-Ikrām");
  });
});
