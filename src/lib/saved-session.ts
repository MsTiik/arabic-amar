import type { ExerciseDeck, ExerciseQuestion } from "./types";

/**
 * The practice session in progress, kept for this tab so a reload carries on
 * from the same card. sessionStorage survives a reload but is private to the
 * tab, and the runner clears it when the learner finishes or leaves, so
 * opening a deck again always starts a fresh session.
 */
export interface SessionState {
  /** The questions being asked, including re-asked copies of misses. */
  questions: ExerciseQuestion[];
  index: number;
  results: { correct: number; wrong: number };
  missedWordIds: string[];
  combo: number;
  bestCombo: number;
}

export interface SavedSession {
  /** Which page the session belongs to, e.g. a lesson link or a topic quiz. */
  slot: string;
  savedAt: number;
  /** The deck as built: it is part random and depends on progress, so it can't be rebuilt. */
  deck: ExerciseDeck;
  state: SessionState;
}

const KEY = "arabic-amar:session:v1";
/** A tab reopened later than this starts afresh: other words are due by then. */
const MAX_AGE_MS = 12 * 60 * 60 * 1000;

type Store = Pick<Storage, "getItem" | "setItem" | "removeItem">;

/** `window.sessionStorage` itself throws when storage is blocked in some browsers. */
function tabStorage(): Store | null {
  try {
    return window.sessionStorage;
  } catch {
    return null;
  }
}

export function saveSession(
  session: Omit<SavedSession, "savedAt">,
  store: Store | null = tabStorage(),
  now: number = Date.now(),
): void {
  try {
    store?.setItem(KEY, JSON.stringify({ ...session, savedAt: now }));
  } catch {
    // Full or blocked storage: a reload starts the session again.
  }
}

export function loadSession(
  slot: string,
  store: Store | null = tabStorage(),
  now: number = Date.now(),
): SavedSession | null {
  try {
    const saved = JSON.parse(store?.getItem(KEY) ?? "null") as SavedSession | null;
    if (!saved || saved.slot !== slot || now - saved.savedAt > MAX_AGE_MS) return null;
    return saved.state.questions[saved.state.index] ? saved : null;
  } catch {
    return null;
  }
}

export function clearSession(store: Store | null = tabStorage()): void {
  try {
    store?.removeItem(KEY);
  } catch {
    // Nothing was saved if storage is blocked.
  }
}
