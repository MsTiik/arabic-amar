import { describe, expect, test } from "vitest";

import qaReport from "../../content/content-qa.json";
import { getSiteContent } from "../../src/lib/content";
import { foldForSearch } from "../../src/lib/diacritics";
import { classifyHeaderlessTable } from "../../src/lib/parser";
import { correctNumbersAndTime } from "../../src/lib/post-process";

describe("Numbers lesson coverage", () => {
  const numbers = getSiteContent().vocab.filter((v) => v.topicSlugs.includes("numbers"));

  test("teaches every number from 0 to 20", () => {
    const values = new Set(numbers.map((v) => v.numericValue));
    for (let n = 0; n <= 20; n++) expect(values, `missing ${n}`).toContain(n);
  });

  test("teens use the -a ending on both parts (e.g. thalāthata ʿashara)", () => {
    const thirteen = numbers.find((v) => v.numericValue === 13);
    expect(thirteen?.arabic).toBe("ثَلَاثَةَ عَشَرَ");
    expect(thirteen?.english).toBe("Thirteen");
  });

  test("the content build produced no parser warnings", () => {
    expect(qaReport.totals.parserWarnings).toBe(0);
  });
});

describe("classifyHeaderlessTable", () => {
  test("recognises a headerless continuation of the Numbers vocab table", () => {
    const result = classifyHeaderlessTable([
      ["TEENS (11 - 19)", "١١", "أَحَدَ عَشَرَ", "aḥada ʿashara", "Eleven"],
    ]);
    expect(result).toMatchObject({ kind: "headerless-number-vocab", arabicCol: 2, numberCol: 1 });
  });

  test("recognises worked number sums and the course tracker", () => {
    expect(classifyHeaderlessTable([["300", "+", "48"]]).kind).toBe("number-sum");
    expect(
      classifyHeaderlessTable([["1000", "+", "300", "+", "48 (In arabic we say 8 first then 40)"]]).kind,
    ).toBe("number-sum");
    expect(classifyHeaderlessTable([["Topic Number", "Lesson Number", "Completed?"]]).kind).toBe(
      "progress-tracker",
    );
  });

  test("leaves genuinely unknown shapes unknown", () => {
    expect(classifyHeaderlessTable([["foo", "bar"]]).kind).toBe("unknown");
  });
});

describe("Numbers and Time accuracy fixes", () => {
  const content = getSiteContent();
  const byLesson = (lessonId: string) => content.vocab.filter((v) => v.lessonId === lessonId);

  test("hundreds 300–900 put مِائَة in the genitive (-in)", () => {
    const hundreds = byLesson("lesson-numbers").filter(
      (v) => v.numericValue !== undefined && v.numericValue >= 300 && v.numericValue <= 900,
    );
    expect(hundreds).toHaveLength(7);
    for (const v of hundreds) {
      expect(v.arabic.endsWith("مِائَةٍ"), v.arabic).toBe(true);
      expect(v.pronunciation?.endsWith("-miʾatin"), v.pronunciation).toBe(true);
    }
  });

  test("minute glosses match singular, dual and plural", () => {
    const time = byLesson("lesson-time");
    const find = (arabic: string) => time.find((v) => v.arabicFolded === foldForSearch(arabic));
    const gloss = (arabic: string) => find(arabic)?.english;
    expect(gloss("دقيقة")).toMatch(/^minute \(singular\)/);
    expect(gloss("دقائق")).toMatch(/^minutes \(plural\)/);
    expect(gloss("دقيقتان")).toBe("two minutes (dual)");
    expect(find("دقيقتان")?.pronunciation).toBe("daqīqatāni");
  });

  test("the Numbers rules use the corrected forms", () => {
    const text = content.rules
      .filter((r) => r.lessonId === "lesson-numbers")
      .flatMap((r) => r.examples.flatMap((e) => [e.arabic, e.english]))
      .join("\n");
    expect(text).not.toContain("ثَلَاثُمِائَةٌ");
    expect(text).not.toContain("thalathatuiʾatun");
    expect(text).toContain("thalāthu-miʾatin");
  });

  test("corrections are idempotent and keep IDs (learner progress)", () => {
    const once = correctNumbersAndTime(content);
    const twice = correctNumbersAndTime(once);
    expect(twice).toEqual(once);
    expect(once.vocab.map((v) => v.id)).toEqual(content.vocab.map((v) => v.id));
  });
});
