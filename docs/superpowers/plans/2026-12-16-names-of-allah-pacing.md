# Names of Allah Pacing Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace "a whole new set every day" with ~3 new names a day, still-learning names first, a "Keep practising / Move on" choice at set ends, paired names taught together, and a tricky-names drill.

**Architecture:** All state is derived from existing per-name progress in `src/lib/names-of-allah.ts` (pure functions, unit-tested), plus one new progress field `firstSeenDay` and one device setting (pace). The exercise runner gains two small generic capabilities: multi-word questions (`wordIds`) and re-asking a missed question once. UI surfaces (names page, practice card, nudge, end screen) read one `getNamesPlan()` result so they can't disagree.

**Tech Stack:** Next.js (App Router, this repo's version — read `node_modules/next/dist/docs/` before touching routing), React, TypeScript, Vitest.

**Spec:** `docs/superpowers/specs/2026-12-16-names-of-allah-pacing-design.md`

## Global Constraints

- Default pace 3 units/day; choices 3 · 5 · 9; localStorage key `arabic-amar:names-pace:v1`.
- A pair counts as one unit. Pairs: `al-qabid/al-basit`, `al-khafid/ar-rafi`, `al-muizz/al-mudhill`, `al-muntaqim/al-afuw`, `ad-darr/an-nafi`.
- Set ready = all names introduced AND ≥ 7 names with `learningReps >= 2` (or graduated).
- Session caps: due ≤ 8, still-learning ≤ 6, match round ≤ 6 tiles and only when ≥ 3 units; tricky drill ≤ 12 units.
- Tricky = started, not graduated, `attempts - correct >= 3`.
- Never block moving on. No new streak/penalty mechanics.
- Do not change `scheduleWord`.
- Names stay in `NAMES_OF_ALLAH_VOCAB`; no vocabulary-bank change (not Level 2).
- Done means: `npm run typecheck`, `npm run lint`, `npm test` all pass.

## Review Focus

1. Returning learner with old progress (no `firstSeenDay`, sets partly seen under the old rule) — must land on a sensible active set and not be told everything is new. Test in Task 3.
2. Learner who finished all 99 — only review/done states, no "Set 12". Test in Task 3.
3. Learner who moved on from an unready Set N — Set N's weak names still appear (via due reviews), the offer is about the new active set. Test in Task 3.
4. Day rollover at local midnight — "introduced today" and "correct today" use `localDateIso`, not UTC. Test in Task 1 and Task 4.
5. Pair answered on a device that syncs — both names' records updated, daily count +1 only. Test in Task 1 and Task 5.

---

### Task 1: `firstSeenDay` and single-count attempts in progress

**Files:**
- Modify: `src/lib/types.ts` (`WordProgress`), `src/lib/progress.ts` (`recordAttempt`, `mergeProgress`)
- Test: `tests/lib/progress-sync.test.ts`, `tests/lib/srs.test.ts` (or a new `tests/lib/first-seen.test.ts` if those files don't exercise `recordAttempt`)

**Interfaces:**
- Produces: `WordProgress.firstSeenDay?: string` (local YYYY-MM-DD); `recordAttempt(wordId, correct, opts?: { dueReview?: boolean; countInDaily?: boolean })` — `countInDaily` defaults to `true`; when `false`, `daily.today.cardsSeen/correct/dueSeen` are not incremented.

- [ ] **Step 1: Failing tests**
  - `firstSeenDay is set on first attempt and never changed`: record twice on different mocked days → equals first day (use `localDateIso`).
  - `countInDaily false skips daily counters but updates the word`.
  - `mergeProgress keeps the earliest firstSeenDay`: local `{firstSeenDay:"2026-12-10", lastSeen newer}`, remote `{firstSeenDay:"2026-12-08"}` → merged word has `"2026-12-08"` and local's other fields.
  - Missing on one side → keep the defined one.
- [ ] **Step 2: Run** `npx vitest run tests/lib/progress-sync.test.ts` → FAIL.
- [ ] **Step 3: Implement.** In `recordAttempt`, set `word.firstSeenDay ??= todayIso()` (local date). In `mergeProgress`, after `strongerWordProgress`, set `firstSeenDay` to the lexicographically smaller defined value.
- [ ] **Step 4: Run** the tests → PASS; also `npm test` to confirm nothing else broke.
- [ ] **Step 5: Commit** `feat(progress): track first-seen day; allow attempts outside daily count`

### Task 2: Units and set boundaries

**Files:**
- Modify: `src/lib/names-of-allah.ts`
- Test: `tests/lib/names-of-allah.test.ts` (update existing set tests: sizes are no longer all 9)

**Interfaces:**
- Produces:
  - `interface NameUnit { id: string; names: NameOfAllah[]; wordIds: string[] }` — id is the name id, or `"pair__<a>__<b>"`.
  - `NAME_PAIRS: readonly [string, string][]` (the five pairs above, list order).
  - `getNameUnits(): NameUnit[]` (95 units, list order).
  - `getNamesOfAllahSets(): NameOfAllah[][]` keeps its signature; sets built by chunking 9 names but extending a set to include a pair's partner. Result: sets 1–8 = 9 names, set 9 = 10, set 10 = 8, set 11 = 9.
  - `getSetUnits(setIndex: number): NameUnit[]`.
  - `NAMES_OF_ALLAH_SET_COUNT` stays 11. Update the page copy "11 sets of 9" in Task 6.

- [ ] **Step 1: Failing tests** — `no pair crosses a set boundary`; `set sizes are [9,9,9,9,9,9,9,9,10,8,9]`; `units total 95 and cover all 99 names once`; `setIndexForNameId("al-afuw") === 8`.
- [ ] **Step 2: Run** `npx vitest run tests/lib/names-of-allah.test.ts` → FAIL.
- [ ] **Step 3: Implement** set building: walk names in order, close a set at 9 unless the 9th name's pair partner is next, in which case include it.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(names): paired-name units; keep pairs inside one set`

### Task 3: Learner state — `getNamesPlan`

**Files:**
- Modify: `src/lib/names-of-allah.ts`
- Test: `tests/lib/names-of-allah.test.ts`

**Interfaces:**
- Consumes: Task 1 `firstSeenDay`, Task 2 units/sets.
- Produces:
  - `type NameState = "new" | "learning" | "solid" | "learned"` and `getNameState(progress, wordId): NameState` (`learning` = started, `learningReps < 2`; `solid` = `learningReps === 2`; `learned` = graduated, i.e. `learningReps >= 3`). Use `srsOf`-equivalent logic for legacy records — export a helper `learningRepsOf(word)` from `progress.ts` rather than duplicating.
  - `isTrickyName(progress, wordId): boolean`.
  - `getActiveSetIndex(progress): number` — highest set with any started name, else 0.
  - `isSetReady(progress, setIndex): boolean`.
  - `unitsIntroducedToday(progress, today: string): number` (a unit counts if any of its names has `firstSeenDay === today`).
  - `type NamesPrimary = { kind: "continue"; setIndex: number } | { kind: "keep"; setIndex: number } | { kind: "review"; count: number } | { kind: "done" }`
  - `interface NamesPlan { activeSet: number; ready: boolean; paceLeft: number; primary: NamesPrimary; secondary: { kind: "move"; setIndex: number } | { kind: "more" } | null; learningCount: number; trickyCount: number; dueCount: number }`
  - `getNamesPlan(progress, { pace: number; now?: Date }): NamesPlan` implementing the spec table exactly:

| State | primary | secondary |
|---|---|---|
| active set has new names, paceLeft > 0 | continue(A) | null |
| A fully introduced, ready, paceLeft > 0, A < 10 | continue(A+1) | null |
| A fully introduced, not ready, A < 10 | keep(A) | move(A+1) |
| paceLeft = 0 (or all 99 introduced) and something reviewable* | review(count) | more (if any name new) else null |
| nothing reviewable, paceLeft = 0 | done | more (if any name new) else null |

  *reviewable = due names + still-learning names of A not correct today. The "keep" row wins over the pace rows (keep needs no pace).

- [ ] **Step 1: Failing tests**, one per row, plus Review Focus 1–3: legacy progress (records without `firstSeenDay`, sets 1–2 fully seen with low reps) → `keep(1)` with `move(2)`; all 99 graduated, none due → `done`, secondary null; moved on (set 3 has 1 started name, set 2 unready) → active 2 (0-based), set 2's due names counted in `dueCount`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(names): derive learner plan (active set, readiness, pace)`

### Task 4: Session builder by mode

**Files:**
- Modify: `src/lib/names-of-allah.ts`, `src/lib/types.ts` (`ExerciseQuestion.wordIds?: string[]`, `ExerciseDeck.requeueMisses?: boolean`)
- Test: `tests/lib/names-of-allah.test.ts` (replace the old session-deck tests)

**Interfaces:**
- Consumes: Tasks 2–3.
- Produces:
  - `type NamesSessionMode = "continue" | "keep" | "move" | "more" | "tricky" | "set"`
  - `buildNamesOfAllahSessionDeck(progress, opts: { mode?: NamesSessionMode; setIndex?: number; pace?: number; now?: Date }): ExerciseDeck | null` (mode defaults to `"continue"`, pace to 3). Returned deck has `requeueMisses: true`.
  - Order: due (≤ 8, most overdue first) → still-learning of the active set not correct today (≤ 6) → new units (intro cards first, then their recall questions shuffled in among the rest) → match (≤ 6 tiles, only if ≥ 3 units).
  - New units: `continue` = min(paceLeft, remaining in target set); `move` = pace from set A+1; `more` = pace from the first set with new names; `keep` = 0; `tricky` = 0 and only tricky units (≤ 12) with no due/learning; `set` = whole set if fully introduced, else up to pace of its new units plus its started names.
  - Pair unit questions: intro card showing both Arabic names joined with a space, both meanings joined with ", "; recall question with `wordIds: [a, b]`, no `wordId`, prompt Arabic = joined names, options = this pair's joined meaning + 3 other pairs' joined meanings (deterministic by seed). Match tile = joined text.
  - Title: `Names of Allah · Set N of 11` for continue/move/keep/set; `Names of Allah · Review` / `· Tricky names` otherwise.
  - Returns null when nothing to ask.

- [ ] **Step 1: Failing tests** — `continue introduces at most 3 units and puts reviews first`; `continue introduces nothing once 3 units were introduced today`; `keep has no intro cards`; `still-learning correct today are skipped`; `pair recall question has wordIds of both names and no wordId`; `pair unit counts as one toward pace`; `tricky deck contains only tricky units, max 12`; `move introduces from the next set even with pace used`; `match round omitted under 3 units`; day boundary uses local date (mock `now` at 23:30 vs 00:30 local).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.** Reuse `makeMultipleChoiceDeck` for single names; build pair questions directly.
- [ ] **Step 4: Run** → PASS.
- [ ] **Step 5: Commit** `feat(names): session builder with pacing, keep/move/more/tricky modes, paired questions`

### Task 5: Runner — multi-word attempts and re-asking misses

**Files:**
- Modify: `src/components/exercise-runner.tsx`, `src/components/practice-client.tsx`
- Test: extend an existing runner/practice test if one exists; otherwise cover the pure helper below in `tests/lib/exercises.test.ts`.

**Interfaces:**
- Consumes: `ExerciseQuestion.wordIds`, `ExerciseDeck.requeueMisses`, Task 1 `countInDaily`.
- Produces:
  - `onAttempt(wordId: string | undefined, correct: boolean, question: ExerciseQuestion)` (third param added; existing callers ignore it).
  - Pure helper in `src/lib/exercises.ts`: `requeueMissed(questions: ExerciseQuestion[], index: number, gap = 3): ExerciseQuestion[]` — inserts a copy (id suffixed `__again`) at `index + 1 + gap` (or end), only if the question isn't already a copy and isn't intro/match.
  - In practice-client: if `question.wordIds`, call `recordAttempt` for each, `countInDaily` true only for the first.

- [ ] **Step 1: Failing tests** for `requeueMissed`: inserts at index+4; clamps to end; doesn't requeue a `__again` copy; ignores intro.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement** helper; runner keeps questions in state (initialised from `deck.questions`, reset on "run again") and calls the helper on a wrong answer when `deck.requeueMisses`. Graded totals on the completion screen count first attempts only.
- [ ] **Step 4: Run** `npm test` → PASS; `npm run typecheck`.
- [ ] **Step 5: Commit** `feat(runner): multi-word questions; re-ask missed questions once`

### Task 6: Pace setting, routes and UI surfaces

**Files:**
- Modify: `src/lib/names-of-allah.ts` (pace storage), `src/components/practice-client.tsx`, `src/components/names-of-allah-client.tsx`, `src/components/names-of-allah-nudge.tsx`
- Create: `src/components/names-of-allah-session-end.tsx`
- Test: `tests/lib/names-of-allah.test.ts` (pace storage + `getNamesNudge` adapted to the plan)

**Interfaces:**
- Consumes: `getNamesPlan`, `buildNamesOfAllahSessionDeck`.
- Produces:
  - `NAMES_PACE_STORAGE_KEY = "arabic-amar:names-pace:v1"`, `NAMES_PACE_CHOICES = [3, 5, 9] as const`, `readNamesPace(storage): number` (invalid/blocked → 3), `writeNamesPace(storage, pace)`.
  - Route: `/practice?deck=names-of-allah&mode=<NamesSessionMode>[&set=N]`; no `mode` = `continue`. Parse with an allow-list; unknown → continue.
  - `getNamesNudge` returns its kinds from `getNamesPlan` (`keep` → "Keep practising Set N", `continue` → "Continue · Set N", `review` → "N names to review").

- [ ] **Step 1: Failing tests** — pace read/write incl. blocked storage; nudge kinds for keep/continue/review/done (done → null).
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement UI:**
  - Names page header: primary + secondary buttons from the plan; labels: "Continue · Set N of 11", "Keep practising Set N", "Move on to Set N+1", "Review N names", "Done for today", "Learn more names anyway"; when `trickyCount ≥ 1` a "Practise tricky names (N)" link; pace picker "New names per day: 3 (recommended) · 5 · 9".
  - Intro copy: replace "11 sets of 9" with "11 numbered sets"; replace the source note with the spec's line ("The hadith that Allah has ninety-nine names is authentic (Bukhārī 2736, Muslim 2677). The list and order used here come from Tirmidhī 3507, which many hadith scholars judge to be a narrator's addition; Allah's names are not limited to these."), linking sunnah.com/bukhari:2736, /muslim:2677, /tirmidhi:3507.
  - Each set row: "learned x · learning y · new z"; per-name tags "learning" / "tricky".
  - Practice page Names card description from the plan.
  - `names-of-allah-session-end.tsx`: passed as `completionExtra` for names decks; reads progress after the session; if the plan's primary is `continue` with a set after the one just practised, shows "Set N is ready — Start Set N+1"; otherwise shows the plan's primary as a link.
- [ ] **Step 4: Run** `npm run typecheck && npm run lint && npm test` → all pass.
- [ ] **Step 5: Commit** `feat(names): pace setting, keep/move choices, tricky drill, honest list note`

### Task 7: Browser verification

- [ ] Run the dev server and check in a browser with fresh storage: first session = ≤ 3 intro units then quiz; second Continue the same day → review/done, not new names; "Learn more names anyway" adds one batch; pace 9 → 9 units.
- [ ] Seed progress (via localStorage) for: set 1 fully introduced and unready → "Keep practising Set 1" + "Move on to Set 2"; both buttons work; tricky button appears for a name with 3 misses; a pair shows as one question and updates both names.
- [ ] Check no console errors; mobile width layout of the new buttons.
- [ ] Commit any fixes.
