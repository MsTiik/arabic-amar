import { expect, test } from "vitest";

import { clearSession, loadSession, saveSession } from "../../src/lib/saved-session";
import type { ExerciseDeck } from "../../src/lib/types";

function memoryStore() {
  const data = new Map<string, string>();
  return {
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
    removeItem: (key: string) => void data.delete(key),
  };
}

const deck: ExerciseDeck = {
  id: "d",
  title: "D",
  questions: ["a", "b", "c"].map((id) => ({ id, kind: "flashcard", wordId: id, prompt: id })),
};
const state = {
  questions: deck.questions,
  index: 1,
  results: { correct: 0, wrong: 1 },
  missedWordIds: ["a"],
  combo: 0,
  bestCombo: 0,
};

test("a reload gets the same deck back at the same card, with the score so far", () => {
  const store = memoryStore();
  saveSession({ slot: "/start/family", deck, state }, store);
  expect(loadSession("/start/family", store)).toMatchObject({ deck, state });
});

test("another page never picks up the session", () => {
  const store = memoryStore();
  saveSession({ slot: "/start/family", deck, state }, store);
  expect(loadSession("/start/jobs-1", store)).toBeNull();
});

test("finished, old or damaged sessions are not carried on", () => {
  const store = memoryStore();
  saveSession({ slot: "s", deck, state }, store, 0);
  expect(loadSession("s", store, 13 * 60 * 60 * 1000)).toBeNull();
  saveSession({ slot: "s", deck, state: { ...state, index: 3 } }, store);
  expect(loadSession("s", store)).toBeNull();
  store.setItem("arabic-amar:session:v1", "{broken");
  expect(loadSession("s", store)).toBeNull();
  saveSession({ slot: "s", deck, state }, store);
  clearSession(store);
  expect(loadSession("s", store)).toBeNull();
});

test("blocked or full storage never breaks a session", () => {
  const blocked = {
    getItem: () => { throw new Error("blocked"); },
    setItem: () => { throw new Error("full"); },
    removeItem: () => { throw new Error("blocked"); },
  };
  expect(() => saveSession({ slot: "s", deck, state }, blocked)).not.toThrow();
  expect(loadSession("s", blocked)).toBeNull();
  expect(() => clearSession(blocked)).not.toThrow();
  expect(loadSession("s", null)).toBeNull();
});
