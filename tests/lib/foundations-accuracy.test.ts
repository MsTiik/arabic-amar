import { describe, expect, test } from "vitest";

import { ALPHABET } from "../../src/data/foundations/alphabet";
import * as tajweed from "../../src/data/foundations/tajweed";

const tajweedText = JSON.stringify(tajweed);

describe("Foundations accuracy", () => {
  test("lughat aḍ-ḍād names the Arabic language, not the Qur'ān", () => {
    const dad = ALPHABET.find((letter) => letter.name === "ḍād")!;
    expect(dad.pronunciationHint).toContain("Arabic is called 'lughat aḍ-ḍād'");
    expect(dad.pronunciationHint).not.toMatch(/Qur'ān is called/);
  });

  test("the alif example is a real alif, not the silent alif of اللَّه", () => {
    const alif = ALPHABET.find((letter) => letter.name === "alif")!;
    expect(alif.example.arabic).not.toBe("اللَّه");
  });

  test("shadda shows in transliteration (nabiyy)", () => {
    expect(ALPHABET.find((letter) => letter.name === "nūn")!.example.translit).toBe("nabiyy");
  });

  test("tajweed text avoids the known errors", () => {
    expect(tajweedText).not.toContain("رْا");
    expect(tajweedText).not.toContain("just a quick “uh” sound");
    expect(tajweedText).toContain("Idghām only happens across two words");
  });
});
