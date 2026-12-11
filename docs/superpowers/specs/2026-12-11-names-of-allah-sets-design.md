# Names of Allah: sets, mixed practice, own review queue

Date: 2026-12-11 · Branch: `names-of-allah-redesign`

## Why

Few learners spend time on the Names of Allah. The code explains it: practice is
one 99-flashcard session that always restarts at name 1, nothing brings practised
names back, there is only one exercise type, the collection page is a wall of 99
large cards, and analytics can't show where people stop. The goal is short,
resumable sessions that learners come back to, and data on where they drop off.

## Goals

- Split the 99 names into **11 numbered sets of 9**, in the existing order, shown as
  "Set N of 11" with per-set progress and a **Continue** button.
- Each Names session = the current set's unstarted names + names due for review,
  practised with mixed exercise types.
- Names get **their own review queue**, plus a gentle nudge after the main session.
- Collection page browses by set, with explanations hidden until tapped.
- A new analytics event records how far into a session someone got before leaving.
- Names become searchable in the /vocabulary search.

## Non-goals

- Themed groups (mercy, power, knowledge…). Possible later on top of sets; needs the teacher.
- Audio in this change. Searching for good human recordings is a separate track (see Audio).
- Audit Phase 3 (mastery/SRS changes). The existing mastery and scheduling stay as they are.
- Changing which names are listed, their order, or the "Which 99" note wording.

## Anti-goals (a failure even if it works)

- Names showing up in the main daily review, in "Add new words", or in Home word totals.
- Nudging learners who have never practised a name. It must not read as pushing
  religious content on everyone.
- Learners losing progress: word IDs `names-of-allah__<id>` must not change.
- Computer-voice (TTS) pronunciation of the names.

## Constraints

- Next.js 16 with breaking changes: read `node_modules/next/dist/docs/` before Next.js code.
- Don't touch `content/audio-*.json`, `public/audio`, `src/lib/audio*.ts`.
- Never hand-edit `content/content.json`. Revert `content/audio-manifest.json` after `npm run build`.
- The `#<id>` anchors on `/vocabulary/names-of-allah` must keep working
  (`src/data/verb-families.ts:341` links to `#al-baqi`).
- Done means `npm run lint && npm run typecheck && npm test && npm run content:level2:validate && npm run build` pass.

## Approaches considered

- **A. Derive state from existing per-name progress (chosen).** A name is "started" if
  `progress.words[id]` exists. Current set = first set with an unstarted name. Due =
  started names whose `nextDue` has passed. No new stored state, syncs through the
  existing sign-in, and learners with past practice land in the right set straight away.
  Resume is per name, not per card, which is the behaviour we want.
- **B. Store a separate Names bookmark (set + card index) in progress.** Exact-card
  resume, but needs a sync-schema change, migration, and handling for the bookmark and
  per-name progress disagreeing. Rejected: high cost, small gain.
- Sets: **numbered sets (chosen)** over themed groups, because themes need the teacher to
  choose and check them, and uneven group sizes complicate Continue.
- Reviews: **own queue + nudge (chosen)** over joining the main daily review, so names stay
  apart from everyday vocabulary.

## Design

### Sets and state (`src/lib/names-of-allah.ts`)

- `NAMES_OF_ALLAH_SET_SIZE = 9`, `getNamesOfAllahSets()` → 11 arrays, in list order.
- Pure helpers taking `UserProgress` (all unit-tested):
  - `getNameSetProgress(progress)` → per set: started count, known count (mastery ≥ 2), total.
  - `getCurrentNameSetIndex(progress)` → first set with an unstarted name; if all are
    started, the last set (or a "all sets started" state: review-only sessions).
  - `getDueNameIds(progress)` → started names with `nextDue <= now`, most overdue first.
  - `hasStartedNames(progress)` → any name has a progress record (gates the nudge).
- Keep `nameOfAllahWordId`, `NAMES_OF_ALLAH_WORD_IDS`, `summarizeNamesOfAllahProgress`.

### Session deck

`buildNamesOfAllahSessionDeck(progress, { setIndex? })`:

1. **Meet**: ungraded intro cards for the set's unstarted names (Arabic, translit,
   meaning, explanation, sources, `showAudio: false`) with a **Next** button.
2. **Recall**: multiple choice Arabic → English for those new names plus up to 9 due
   names, shuffled. Distractors come from other names' meanings.
3. **Match**: one matching round of the set's 9 names.

About 20 cards. If the current set has nothing new, the session is the due names (multiple
choice) plus a match round. If there's nothing due and nothing new, show a short
"All 99 started, nothing due today" state with a link to browse.
Opening a set directly (`setIndex` given) practises that whole set (flashcards for its
unstarted names, multiple choice for all 9, match), plus due names.

- URL: `/practice?deck=names-of-allah` = Continue; `/practice?deck=names-of-allah&set=N` = a set.
- Deck id stays `deck-names-of-allah` (analytics continuity); title "Names of Allah · Set N of 11".
- Reuse `makeMultipleChoiceDeck` / `makeMatchPairsDeck` from `src/lib/exercises.ts`
  with `NAMES_OF_ALLAH_VOCAB` as the pool. The exercise runner already renders mixed
  kinds in one deck.
- Practice page "Names of Allah" DeckCard → "Continue · Set N of 11" (+ "4 due").

### Own review queue and nudge

- Names never enter `study.vocab`, so the main due/new/weak decks and Home totals are unchanged.
- **End-screen nudge**: when "Review due cards" or "Today's session" ends and the learner
  has started names and has names due (or an unfinished current set), the completion
  screen shows one card: "4 Names of Allah due · about 2 min" + Continue. Never mid-session,
  never for learners who haven't started. *(Builder's call)* At most once per day: after it
  has been shown, later end screens that day skip it (local, per device; a date in
  `localStorage` is enough, so there's no sync change).

### Calls made during review (builder's calls, easy to change)

- A set counts as "done" for Continue once all 9 names are **started**, even if some were
  missed. Missed names come back through the Names review queue.
- **Meeting cards are intro cards, not graded** (revised on recheck). A first-time name is
  shown with Arabic, translit, meaning and explanation, and a single **Next** button; it
  records no attempt and doesn't count toward the session score. The multiple-choice card
  later in the same session is the first graded attempt. Why: asking "did you get it
  right?" about a name never seen before is meaningless self-marking (the audit's "teach
  before you test", 3.2), and it keeps "started" honest: a learner who leaves during the
  intro cards hasn't started those names, so Continue shows them again. This is a
  Names-only use of a new `intro` flag on flashcard questions, not a change to other decks.
- Match rounds don't record per-word attempts (existing `match-pairs` behaviour).
- **Home + /vocabulary teaser**: shows "N names due" or "Set N of 11 · x of 9 started";
  the secondary button becomes **Continue**. Before any practice: "Start with set 1".

### Collection page (`/vocabulary/names-of-allah`)

- Header keeps the title, source note and "Which 99" note unchanged; main button becomes
  **Continue · Set N of 11** (or "Start set 1").
- Body: 11 set sections, each with a header "Set N · first name – last name", progress
  (x of 9 started, y known), and "Practise this set". The current set is open; others collapsed.
- Inside a set: compact rows/cards (Arabic, translit reveal, short meaning, mastery dots).
  Tapping opens the explanation and source links.
- Visiting `#<id>` opens that name's set, expands that name and scrolls to it.

### Analytics (`src/lib/analytics.ts`, `exercise-runner.tsx`)

- New event `practice_session_exited`: the session info fields plus
  `question_index` (0-based card reached), `answered`, `correct`, `wrong`, and
  `reason: "exit_button" | "left_page"`. Fires once per session, for **every deck**,
  when a session that has started ends without completing. `left_page` = the runner
  unmounts (in-app navigation) or `pagehide` fires (tab closed, page navigated).
  Not `visibilitychange`: on phones that fires on every app switch, and those learners
  often come back. (Revised on recheck.)
- Names sessions add `set_number` (1–11, or 0 for review-only) to start/complete/exit.

### Vocabulary search

- Add `NAMES_OF_ALLAH_VOCAB` to `getVocabularyBankContent` (the /vocabulary page only),
  with a "Names of Allah" topic (href `/vocabulary/names-of-allah`, ordered last) so the
  words group under a proper heading and the topic filter lists it,
  so names are searchable by Arabic, transliteration and English. They are not Level 2,
  so not in `getLevelTwoVocabularyEntries()`. Cover with tests in
  `tests/lib/vocabulary-bank.test.ts`.

### Audio

Stays off (`showAudio: false`). Separately, search for freely licensed human recordings
of the names with the existing pipeline in `../arabic-amar-audio-work`; the user listens and
approves. Only approved recordings would ever be wired in, in a later change.

## Left to the builder

- Exact visual design of set sections and the nudge card (follow existing `surface`,
  `brand-panel`, `chip` styles).
- Due-name ordering beyond "most overdue first", and shuffle seeds.
- Test layout, beyond: set helpers, session deck composition, the exit event, the vocabulary bank.
