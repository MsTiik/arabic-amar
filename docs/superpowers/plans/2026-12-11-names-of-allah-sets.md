# Names of Allah: Sets, Mixed Practice, Own Review Queue — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the 99-card Names of Allah deck into 11 resumable sets of 9 with mixed exercises, a Names-only review queue with a gentle nudge, a browse-by-set collection page, drop-off analytics, and vocabulary search.

**Architecture:** All Names state is derived from existing per-word progress (`progress.words["names-of-allah__<id>"]`); no new stored progress fields. Pure helpers in `src/lib/names-of-allah.ts` (unit-tested) feed the practice page, teaser, collection page and the end-screen nudge. The generic exercise runner gains two small, deck-agnostic features: ungraded intro flashcards and a `practice_session_exited` event.

**Tech Stack:** Next.js 16 (App Router, breaking changes: read `node_modules/next/dist/docs/` before Next.js code), React client components, TypeScript, Vitest, Tailwind classes already in the project.

**Spec:** `docs/superpowers/specs/2026-12-11-names-of-allah-sets-design.md`. Read it first; this plan argues from it.

## Global Constraints

- Work on branch `names-of-allah-redesign` (already created off `main` at PR #104).
- Word IDs stay `names-of-allah__<id>` (`nameOfAllahWordId`). Deck id stays `deck-names-of-allah`.
- Don't change `src/data/names-of-allah.ts`: not the list, the order, the wording, or the "Which 99" note on the page.
- Don't touch `content/audio-*.json`, `public/audio`, `src/lib/audio*.ts`. Names keep `showAudio: false`.
- Names never enter `study.vocab` (practice/home vocab). Main due/new/weak decks and Home totals must be unchanged.
- No changes to `scheduleWord`, `masteryFromProgress` or other SRS/mastery code (audit Phase 3 is out of scope).
- Never hand-edit `content/content.json`. After `npm run build` run `git checkout -- content/audio-manifest.json`.
- `npm run typecheck` gives false errors while a dev server runs: stop it first.
- Copy: "Set N of 11", "Continue", "N names due", "about 2 min". Use the site's house style (sentence case, no exclamation marks in new copy).
- **Commits:** the user commits only on request. Don't commit per task; at the end, show before/after screenshots and ask. Commit messages end with `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`; PR descriptions end with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`. Merge only after the user confirms.
- Done = `npm run lint && npm run typecheck && npm test && npm run content:level2:validate && npm run build` all pass.

## Review Focus

1. **A learner who practised names under the old deck** (records for names 1–15, some mastered) must land in set 2 with the unstarted names of set 2, and see their old names come back when due. → Task 1 test `legacy progress resumes at the first set with an unstarted name`.
2. **All 99 started, nothing due**: Continue must not crash or produce an empty runner. → Task 3 test `returns null when nothing is new and nothing is due`; Task 4 shows the "all started" state.
3. **A learner who has never practised a name** must not see the end-screen nudge. → Task 6 test `no nudge before any name is started`.
4. **`#al-baqi` deep link** (from `src/data/verb-families.ts:341`) must open set containing al-Bāqī, expand it and scroll to it. → Task 8 helper test `setIndexForNameId("al-baqi")`, plus manual check in Task 10.
5. **Exit event double-firing** (exit button followed by unmount, or completion followed by unmount) must send at most one event per session. → Task 5 test on `createExitTracker`.

---

### Task 1: Set and queue helpers

**Files:**
- Modify: `src/lib/names-of-allah.ts`
- Test: `tests/lib/names-of-allah.test.ts` (extend; reuse its `emptyProgress()`)

**Interfaces:**
- Produces (all exported from `src/lib/names-of-allah.ts`):
  - `NAMES_OF_ALLAH_SET_SIZE = 9`, `NAMES_OF_ALLAH_SET_COUNT = 11`
  - `getNamesOfAllahSets(): NameOfAllah[][]` — 11 arrays of 9 in list order
  - `setIndexForNameId(nameId: string): number` — 0-based, `-1` if unknown
  - `interface NameSetProgress { index: number; number: number; names: NameOfAllah[]; started: number; known: number; total: number }` (`number` = index + 1; `known` = mastery ≥ 2)
  - `getNameSetProgress(progress: UserProgress): NameSetProgress[]`
  - `getCurrentNameSetIndex(progress: UserProgress): number | null` — first set with an unstarted name; `null` when all 99 are started
  - `getDueNameIds(progress: UserProgress, now?: Date): string[]` — word IDs of **started** names with `nextDue <= now`, most overdue first
  - `hasStartedNames(progress: UserProgress): boolean`
  - A name is "started" iff `progress.words[nameOfAllahWordId(name)]` exists.

- [ ] **Step 1: Write failing tests**

```ts
describe("Names of Allah sets", () => {
  test("splits 99 names into 11 sets of 9 in list order", () => {
    const sets = getNamesOfAllahSets();
    expect(sets).toHaveLength(11);
    expect(sets.every((s) => s.length === 9)).toBe(true);
    expect(sets.flat().map((n) => n.id)).toEqual(NAMES_OF_ALLAH.map((n) => n.id));
  });
  test("setIndexForNameId", () => {
    expect(setIndexForNameId(NAMES_OF_ALLAH[0].id)).toBe(0);
    expect(setIndexForNameId(NAMES_OF_ALLAH[9].id)).toBe(1);
    expect(setIndexForNameId("al-baqi")).toBe(Math.floor(NAMES_OF_ALLAH.findIndex((n) => n.id === "al-baqi") / 9));
    expect(setIndexForNameId("nope")).toBe(-1);
  });
  test("fresh learner starts at set 0 with nothing due", () => {
    const p = emptyProgress();
    expect(getCurrentNameSetIndex(p)).toBe(0);
    expect(getDueNameIds(p)).toEqual([]);
    expect(hasStartedNames(p)).toBe(false);
  });
  test("legacy progress resumes at the first set with an unstarted name", () => {
    // records for names 1–15 (set 0 complete, set 1 has 6 started)
    // expect getCurrentNameSetIndex === 1, getNameSetProgress[1].started === 6
  });
  test("due names are started names past nextDue, most overdue first", () => {
    // three records: nextDue yesterday, last week, tomorrow → [lastWeek, yesterday]
  });
  test("all 99 started → current set is null", () => { /* … */ });
  test("known counts mastery >= 2", () => { /* … */ });
});
```

- [ ] **Step 2:** `npx vitest run tests/lib/names-of-allah.test.ts` → FAIL (exports missing).
- [ ] **Step 3:** Implement the helpers listed under Interfaces.
- [ ] **Step 4:** Re-run → PASS.

---

### Task 2: Ungraded intro flashcards in the exercise runner

**Files:**
- Modify: `src/lib/types.ts` (`ExerciseQuestion`), `src/lib/exercises.ts`, `src/components/exercise-runner.tsx` (`FlashcardView` ~592–745, `recordAndAdvance` ~171–200, `CompletionScreen` ~323)
- Test: `tests/lib/exercises.test.ts`

**Interfaces:**
- Produces:
  - `ExerciseQuestion.intro?: boolean` — doc comment: "Flashcard shown to meet a word: one Next button, no attempt recorded, not scored."
  - `gradedQuestionCount(deck: ExerciseDeck): number` in `src/lib/exercises.ts` — questions without `intro: true`.

- [ ] **Step 1: Failing test** — `gradedQuestionCount` returns 3 for a deck of 2 intro + 3 normal questions.
- [ ] **Step 2:** Run `npx vitest run tests/lib/exercises.test.ts` → FAIL.
- [ ] **Step 3:** Implement `gradedQuestionCount`. In the runner:
  - `FlashcardView`: when `question.intro`, render the card **already showing both sides' content** (Arabic, translit via `TranslitReveal`, meaning, `answerDetail`, `sourceLabel`) and one primary **Next** button in place of "Got it wrong / Got it right". No `answerFeedback` sound.
  - Runner: a new `advanceIntro()` that moves to the next card (or finishes) **without** calling `onAttempt`, without touching `results`/`combo`.
  - Completion and `practice_session_completed`: use `gradedQuestionCount(deck)` as the total for accuracy. Session info `question_count` stays `deck.questions.length` (cards shown).
  - Decks without intro cards must render exactly as before.
- [ ] **Step 4:** Re-run tests → PASS. `npm run typecheck` → clean.

---

### Task 3: Names session deck

**Files:**
- Modify: `src/lib/names-of-allah.ts` (replace `buildNamesOfAllahFlashcardDeck`), `src/lib/types.ts` (`ExerciseDeck`)
- Test: `tests/lib/names-of-allah.test.ts` (replace the old flashcard-deck tests)

**Interfaces:**
- Consumes: Task 1 helpers; `makeMultipleChoiceDeck(vocab, pool, "ar-to-en", opts, formSeed?)` and `makeMatchPairsDeck(vocab, { …, pairsPerRound })` from `src/lib/exercises.ts`; `intro` from Task 2.
- Produces:
  - `ExerciseDeck.setNumber?: number` (1–11; `0` = review-only Names session). Used by Task 5 analytics.
  - `buildNamesOfAllahSessionDeck(progress: UserProgress, opts?: { setIndex?: number; now?: Date }): ExerciseDeck | null`
  - `NAMES_OF_ALLAH_MAX_DUE_PER_SESSION = 9`

Deck composition, in this order:
1. Intro cards (`kind: "flashcard"`, `intro: true`, `showAudio: false`, `promptArabic`, `promptHint` = transliteration, `prompt` = shortMeaning, `answerDetail` = explanation, `sourceLabel`) for the target set's **unstarted** names, in list order.
2. Multiple choice `ar-to-en` over: the target set's unstarted names (Continue) **or** all 9 of the set (`setIndex` given), plus up to 9 due names not already included; pool = `NAMES_OF_ALLAH_VOCAB`; shuffled together. Question ids must stay unique (prefix with the deck id if needed).
3. One match round of the target set's 9 names (`pairsPerRound: 9`).

Target set = `opts.setIndex ?? getCurrentNameSetIndex(progress)`. If the target is `null` (all started): review-only deck = multiple choice over due names (≤ 9) + one match round of those due names if ≥ 2; `setNumber: 0`; title "Names of Allah · Review". Otherwise title `Names of Allah · Set ${n} of 11`, `setNumber: n`. `id: "deck-names-of-allah"`, `topicSlug: NAMES_OF_ALLAH_TOPIC_SLUG`. Return `null` when there would be no questions.

- [ ] **Step 1: Failing tests**
  - `fresh learner: 9 intro cards, then 9 multiple choice, then 1 match round of 9` (assert kinds in order, `intro` true on first 9, all MC wordIds in set 0, match `pairs.length === 9`, `setNumber === 1`, title "Names of Allah · Set 1 of 11").
  - `continue mixes due names into multiple choice, capped at 9` (12 due names from set 0 + set 1 current → MC count = 9 new + 9 due).
  - `explicit setIndex practises the whole set` (set 0 fully started, `setIndex: 0` → 0 intro, 9 MC).
  - `returns null when nothing is new and nothing is due`.
  - `review-only when all started and some due` (`setNumber === 0`, no intro cards).
  - `every question for a name uses the names-of-allah__ word id`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement; delete `buildNamesOfAllahFlashcardDeck` and update its imports (practice-client is rewired in Task 4).
- [ ] **Step 4:** Run → PASS.

---

### Task 4: Practice page wiring

**Files:**
- Modify: `src/components/practice-client.tsx` (`buildUrlDeck` ~68–135, `PracticeInner` ~140, Names `DeckCard` ~416–424)

**Interfaces:**
- Consumes: `buildNamesOfAllahSessionDeck`, `getCurrentNameSetIndex`, `getDueNameIds` (Tasks 1, 3).
- Produces: URLs `/practice?deck=names-of-allah` (Continue) and `/practice?deck=names-of-allah&set=N` (N = 1–11; invalid → treat as Continue).

- [ ] **Step 1:** Read `set` from search params and include it in `urlDeckKey` so a different set builds a new deck. Pass `setIndex = N - 1` to `buildNamesOfAllahSessionDeck`. The existing snapshot logic already keeps the deck fixed during a session; leave it.
- [ ] **Step 2:** Names `DeckCard`: title "Names of Allah"; description `Continue · Set N of 11` plus ` · 4 names due` when due > 0; or "All 99 started · N names due" / "All 99 started · nothing due today". Click builds the session deck from current `progress`. When it returns `null`, link to `/vocabulary/names-of-allah` instead of opening an empty runner.
- [ ] **Step 3:** URL deck returning `null` for Names: show the existing empty/picker behaviour (no crash).
- [ ] **Step 4:** `npm run typecheck && npm run lint` → clean. Manual: `npm run dev`, fresh profile, open `/practice?deck=names-of-allah` → "Set 1 of 11", intro cards with Next, then quiz, then match.

---

### Task 5: Drop-off analytics (`practice_session_exited`)

**Files:**
- Modify: `src/lib/analytics.ts`, `src/components/exercise-runner.tsx`
- Create: `src/lib/session-exit.ts`
- Test: `tests/lib/session-exit.test.ts`

**Interfaces:**
- Produces:
  - In `AnalyticsEvents`: `practice_session_started` gains `set_number?: number`; new
    `practice_session_exited: AnalyticsEvents["practice_session_started"] & { question_index: number; answered: number; correct: number; wrong: number; reason: "exit_button" | "left_page" }`.
  - `createExitTracker(send: (reason: "exit_button" | "left_page") => void): { exit(reason): void; complete(): void; reset(): void }` in `src/lib/session-exit.ts` — `exit` calls `send` only if neither `exit` nor `complete` has happened since the last `reset`.

- [ ] **Step 1: Failing tests** — `sends once on exit_button then unmount`, `never sends after complete`, `reset (run again) re-arms it`.
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement `createExitTracker`. In the runner: keep the tracker in a ref; latest index/results in refs; `send` calls `trackEvent("practice_session_exited", {...sessionInfo, question_index, answered, correct, wrong, reason})` where `answered` = graded attempts so far. Call `exit("exit_button")` in the runner's exit handlers before `onExit`; `exit("left_page")` from a `pagehide` listener and from the effect cleanup on unmount; `complete()` where `practice_session_completed` fires; `reset()` in "Run again". Add `set_number: deck.setNumber` to `sessionInfo`. Do **not** use `visibilitychange`. (React dev strict-mode remount can send a spurious dev event; analytics is off in dev, so accept it.)
- [ ] **Step 4:** Run tests → PASS; typecheck clean.

---

### Task 6: End-screen nudge after the main session

**Files:**
- Modify: `src/lib/names-of-allah.ts`, `src/components/exercise-runner.tsx` (`ExerciseRunner` props, `CompletionScreen`), `src/components/practice-client.tsx` (~252)
- Create: `src/components/names-of-allah-nudge.tsx`
- Test: `tests/lib/names-of-allah.test.ts`

**Interfaces:**
- Produces:
  - `type NamesNudge = { kind: "due"; dueCount: number } | { kind: "continue"; setNumber: number; newCount: number }`
  - `getNamesNudge(progress: UserProgress, now?: Date): NamesNudge | null` — `null` if `!hasStartedNames`; `"due"` if due > 0; else `"continue"` if a current set exists; else `null`.
  - `NAMES_NUDGE_STORAGE_KEY = "arabic-amar:names-nudge-shown:v1"`; `shouldShowNamesNudge(storage: Pick<Storage, "getItem">, today: string): boolean`; `markNamesNudgeShown(storage: Pick<Storage, "setItem">, today: string): void` (today = `YYYY-MM-DD`; wrap storage access in try/catch like the other `arabic-amar:*` keys).
  - `ExerciseRunner` prop `completionExtra?: ReactNode`, rendered inside `CompletionScreen` under the stats.
  - `<NamesOfAllahNudge />` — reads progress, computes the nudge, shows nothing if `null` or already shown today; marks shown on first render. Copy: due → "N Names of Allah due · about 2 min"; continue → "Continue Names of Allah · Set N of 11". One button **Continue** → `/practice?deck=names-of-allah`. Styles: existing `surface`/`chip`, gold accent like the teaser.

- [ ] **Step 1: Failing tests** — `no nudge before any name is started`, `due nudge counts due names`, `continue nudge when nothing due`, `null when all started and nothing due`, `shown at most once per day` (fake storage: true, mark, false same day, true next day).
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Implement. In practice-client pass `completionExtra={<NamesOfAllahNudge />}` only when `activeDeck.id` is `"deck-due"` or `"deck-todays-session"`.
- [ ] **Step 4:** Tests PASS; typecheck clean.

---

### Task 7: Teaser (Home and /vocabulary)

**Files:**
- Modify: `src/components/names-of-allah-teaser.tsx`

**Interfaces:**
- Consumes: `hasStartedNames`, `getCurrentNameSetIndex`, `getNameSetProgress`, `getDueNameIds`.

- [ ] **Step 1:** Replace the "New collection" chip copy with "99 names · 11 sets". Status line: not started → "Start with set 1 · 9 names"; started → `Set N of 11 · x of 9 started` plus ` · N names due` when due; all started → "All 99 started · N names due" or "nothing due today". Keep the known/total tile.
- [ ] **Step 2:** Buttons: primary **Continue** (or "Start set 1") → `/practice?deck=names-of-allah`; secondary "Browse the names" → `/vocabulary/names-of-allah`.
- [ ] **Step 3:** typecheck + lint clean.

---

### Task 8: Collection page by set

**Files:**
- Modify: `src/components/names-of-allah-client.tsx`

**Interfaces:**
- Consumes: `getNameSetProgress`, `getCurrentNameSetIndex`, `setIndexForNameId`, `getDueNameIds`.

- [ ] **Step 1:** Header: keep chip, Arabic title, h1, intro, source note and the "Which 99" note **text unchanged** (the intro sentence describing "each card" may be updated to say names are grouped into 11 sets of 9). Primary button → `Continue · Set N of 11` / "Start set 1" / "Review N due names".
- [ ] **Step 2:** Body: 11 `<section>`s, each a disclosure (`<details>`/button with `aria-expanded`): header "Set N" + `first.transliteration – last.transliteration`, progress "x of 9 started · y known", and a "Practise this set" link `/practice?deck=names-of-allah&set=N`. The current set (or set 1) is open by default.
- [ ] **Step 3:** Inside a set: compact grid of names (`id={name.id}` kept for anchors): Arabic (smaller than today's `text-5xl`), `TranslitReveal`, shortMeaning, `MasteryDots`. Tapping a name toggles its explanation + source chips (button with `aria-expanded`/`aria-controls`).
- [ ] **Step 4:** On mount and on `hashchange`: if `location.hash` names a name, open its set (`setIndexForNameId`), expand that name and `scrollIntoView`.
- [ ] **Step 5:** typecheck + lint clean. Manual: `/vocabulary/names-of-allah#al-baqi` opens the right set and name.

---

### Task 9: Names in vocabulary search

**Files:**
- Modify: `src/lib/vocabulary-bank.ts` (`getVocabularyBankContent` ~466–520)
- Test: `tests/lib/vocabulary-bank.test.ts`

**Interfaces:**
- Consumes: `NAMES_OF_ALLAH_VOCAB`, `NAMES_OF_ALLAH_TOPIC_SLUG` from `src/lib/names-of-allah.ts`.
- Produces: bank vocab includes every name; bank topics include `{ slug: "names-of-allah", name: "Names of Allah", href: "/vocabulary/names-of-allah", order: <after Level 2>, lessonIds: ["names-of-allah"], vocabCount, ruleCount: 0, conversationCount: 0 }`.

- [ ] **Step 1: Failing tests** (new `describe("Names of Allah in the vocabulary bank")`, using the file's existing search helper pattern with `getVocabularyBankContent(getSiteContent())`):
  - every `NAMES_OF_ALLAH_WORD_IDS` id, or its merged entry, carries topic slug `names-of-allah`
  - search finds ar-Raḥmān by Arabic without diacritics (`الرحمن`), by transliteration (`rahman`) and by English (its shortMeaning)
  - topics include `names-of-allah` with href `/vocabulary/names-of-allah`
  - `getLevelTwoVocabularyEntries()` contains no `names-of-allah__` ids (names aren't Level 2)
- [ ] **Step 2:** Run → FAIL.
- [ ] **Step 3:** Append names through the same dedupe loop used for Level 2 entries, then add the topic.
- [ ] **Step 4:** `npx vitest run tests/lib/vocabulary-bank.test.ts` → PASS; `npm run content:level2:validate` → PASS.

---

### Task 10: Full verification and before/after screenshots

- [ ] **Step 1:** Stop any dev server. Run `npm run lint && npm run typecheck && npm test && npm run content:level2:validate && npm run build`; all pass. Then `git checkout -- content/audio-manifest.json`; `git status` shows no `content/` changes.
- [ ] **Step 2:** Manual checks with `npm run start` and a fresh browser profile: fresh learner flow (set 1, intro → quiz → match → completion); Continue lands on set 2; `#al-baqi` deep link; nudge appears after "Review due cards" only once names have been started, once per day; main "Review due cards" contains no names; Home word count unchanged.
- [ ] **Step 3:** Screenshots. Install `puppeteer-core` in the scratchpad (not the repo), use the local Chrome. "Before" = https://arabic-amar.vercel.app, "after" = `next start` on the branch. Pages: Home teaser, `/vocabulary` teaser, `/vocabulary/names-of-allah` (desktop + 390px mobile), practice Names DeckCard, an intro card, the completion screen with the nudge. Combine side-by-side images into one PDF in the scratchpad.
- [ ] **Step 4:** Show the PDF to the user and ask whether to commit. On approval: commit, push, open a PR into `main`, and merge only after the user confirms.
