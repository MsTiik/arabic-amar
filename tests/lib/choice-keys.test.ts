import { describe, expect, test } from "vitest";

import { choiceFromKey } from "../../src/lib/choice-keys";

const press = (key: string, extra = {}) => ({ key, repeat: false, altKey: false, ctrlKey: false, metaKey: false, ...extra });

describe("choiceFromKey", () => {
  test("number keys pick answers in order, on English and Arabic keyboards", () => {
    expect(["1", "2", "4", "١", "٣"].map((key) => choiceFromKey(press(key), 4))).toEqual([0, 1, 3, 0, 2]);
  });

  test("ignores numbers without an answer and every other key", () => {
    for (const key of ["0", "5", "a", "", "Enter", "F1", " "]) expect(choiceFromKey(press(key), 4)).toBeNull();
  });

  test("ignores held keys and browser shortcuts such as Cmd+1", () => {
    for (const extra of [{ repeat: true }, { metaKey: true }, { ctrlKey: true }, { altKey: true }]) {
      expect(choiceFromKey(press("1", extra), 4)).toBeNull();
    }
  });
});
