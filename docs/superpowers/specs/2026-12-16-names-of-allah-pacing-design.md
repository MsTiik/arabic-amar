# Names of Allah: gentler pacing, "keep practising", paired names

Date: 2026-12-16 · Stage 1 of 3 (stage 2: data fixes, stage 3: "Learn more" + duʿāʾ)
Research behind this: `reports/Names of Allah learning design.md` (local, not committed).

## Why

Learners get a whole new set of 9 every day: a set counts as done once every
name has merely been *seen*, so tomorrow's session opens the next set and the
names still being learned are buried under 9 new ones. A first session on a
set can run to ~27 cards (plus a long match round). The owner wants learners to
be able to revise names they're still learning, and finds 9 new names a day too
much. Research (Kornell 2009; Rawson & Dunlosky; Anki guidance; how teachers
like Omar Suleiman teach 1–4 related names at a time) supports ~3 new names a
day, still-learning names first, and short sessions.

## Owner decisions

- The app **suggests** "keep practising this set" but always lets learners move on.
- Stage the work; this doc is stage 1 only (no new religious content).
- Trusted authorities for later content: Ustadh Abdulrahman Hassan and
  Muhammad Tim Humble (stage 3).

## Goals

1. New names arrive a few at a time (default 3/day), not a whole set.
2. Every session puts names the learner is still learning before new ones.
3. When a set isn't solid yet, the next session offers "Keep practising Set N"
   first, with "Move on to Set N+1" always available.
4. Paired names are never learned or quizzed alone.
5. A "Tricky names" practice for names the learner keeps missing.
6. One honest line on the status of the Tirmidhi list.

Non-goals: changing the review scheduler (`scheduleWord`), new explanations,
"Learn more", audio, reordering the 99 names, look-alike detection beyond
what falls out naturally.

Anti-goals: anything that blocks a learner from moving on; streak pressure or
penalties tied to the Names; drilling the "harsh" half of a pair on its own.

## Definitions (derived from existing per-name progress, no new storage)

- **New**: no progress record.
- **Still learning**: started, not graduated (`learningReps < 3`, i.e. not yet
  correct on 3 separate days). This already exists in `progress.ts`.
- **Solid for moving on**: correct on at least 2 separate days
  (`learningReps >= 2`) or graduated.
- **Tricky**: started, not graduated, and missed 3+ times
  (`attempts - correct >= 3`).
- **Set ready to move on**: all names introduced and ≥ 7 of the set's names solid.

## Paired names

Treated as one unit everywhere (introduced together, quizzed together, shown
together):

al-Qābiḍ / al-Bāsiṭ · al-Khāfiḍ / ar-Rāfiʿ · al-Muʿizz / al-Mudhill ·
al-Muntaqim / al-ʿAfuww · aḍ-Ḍārr / an-Nāfiʿ

- Intro card shows both names with both meanings.
- Recall question shows both Arabic names together and asks for the pair's
  meaning ("The Withholder, the Extender"); one answer records the attempt for
  **both** names. Distractors are other pairs or joined meaning strings.
- Match round: the pair is one tile.
- Set boundaries move so no pair is split: al-ʿAfuww (#82) joins set 9, which
  becomes 10 names; set 10 becomes 8. Sets stay "numbered sets in list order";
  set sizes are no longer all 9. Tests assert no pair crosses a boundary.
- al-Māniʿ (#90) has no partner in this list (al-Muʿṭī isn't in Tirmidhi 3507);
  it stays single in stage 1, and stage 3 adds the note about pairing it.

## Active set and the primary button (one rule everywhere)

- **Active set A** = the first set (in list order) that still has a new name;
  while nothing in that set is started yet, the set before it (fully
  introduced) stays A, so the keep / move-on choice appears. Names started out
  of order through a later set's "Practise this set" link do not move A; they
  come back through due reviews. Everything introduced: Set 11. (Changed after
  review: "highest set with any started name" let one curious tap on Set 11
  strand Sets 1–10.)
- **Set ready** = every name in A introduced and ≥ 7 of A's names (pairs count
  per name) answered correctly on a day after the day they were introduced
  (`learningReps >= 2`, or graduated).
- **Pace left today** = daily pace − units introduced today (see below).

Primary button (practice card, names page, end-of-session nudge):

| State | Primary | Secondary |
|---|---|---|
| A has new names, pace left | Continue · Set A | — |
| A fully introduced, ready, pace left | Continue · Set A+1 | — |
| A fully introduced, not ready | Keep practising Set A | Move on to Set A+1 |
| Pace used, something to review | Review (N names) | — |
| Pace used, nothing to review | Done for today | Learn more names anyway |

"Move on" and "Learn more names anyway" are explicit learner choices, so they
introduce one batch (pace-sized) even if today's pace is used; each press
introduces one more batch. Moving on needs no stored flag: once a name in A+1
is started, A+1 is the active set. After Set 11 is fully introduced, only the
review rows apply.

Readiness is re-checked at the end of every session: if a "Keep practising"
session made the set ready (typical on the day after the last batch, because
those names are due then), the end screen offers "Start Set A+1" straight away.
This avoids a learner who gets everything right being told to keep practising.

## Daily session (what a Continue / Keep practising session contains)

Built in this order, capped at about 20–25 questions:

1. **Due reviews** of started names (most overdue first), up to 8.
2. **Still-learning** names of the active set not already included and **not
   already answered correctly today** (`lastCorrectDay !== today`), up to 6.
3. **New names** (Continue only): up to the pace left today (default pace 3;
   a pair counts as one unit so a day can introduce 4 names). Each new name
   gets an intro card, then is quizzed later in the same session (a miss comes
   back once, 3+ questions later).
4. A short match round over the names in this session (≤ 6 tiles), only when
   the session has ≥ 3 units.

"Units introduced today": add `firstSeenDay` (local YYYY-MM-DD) to
`WordProgress`, set the first time a word gets any record, merged in sync as
the earliest value; records without it count as not-today.

Whole-set practice (`/practice?deck=names-of-allah&set=N`) practises the
set's started names and introduces new ones only from today's pace left; on a
fully introduced set it practises all of it, as today. A set with nothing
started yet opens with one pace-sized batch, so the link is never empty.
(Changed after review: one batch per press let "Practise this set" on the
current set quietly skip the daily pace; "Learn more names anyway" is the
explicit way past it.)

Pair answers update both names' progress but count once toward the daily goal
and streak totals.

## Pace setting

On the Names page: "New names per day: 3 (recommended) · 5 · 9". Stored on the
device (localStorage, `arabic-amar:names-pace:v1`), default 3. 9 reproduces
roughly today's behaviour.

## Tricky names

A "Practise tricky names (N)" button on the Names page when N ≥ 1: up to 12
tricky names (pairs as units), recall questions only, no intro cards.

## Names page changes

- Each set shows "learned x · still learning y · new z" instead of only known/total.
- Still-learning names get a small "learning" tag; tricky names a "tricky" tag.
- One line under the intro: "The hadith that Allah has ninety-nine names is
  authentic (Bukhārī 2736, Muslim 2677). The list and order used here come from
  Tirmidhī 3507, which many hadith scholars judge to be a narrator's addition;
  Allah's names are not limited to these." Links to the three hadith on sunnah.com.

## Other surfaces

- Practice page card text and the end-of-session nudge use the new states
  ("3 names still learning", "Keep practising Set 2", "Continue · Set 3").
- `/practice?deck=names-of-allah&set=N` (practise a whole set) keeps working,
  with pairs as units.

## Vocabulary bank

No change: names still flow through `NAMES_OF_ALLAH_VOCAB` (not Level 2).

## Testing

Unit tests in `tests/lib/names-of-allah.test.ts` for: unit/pair building and
set boundaries; session order and caps; pace limits across a day; the
ready/not-ready rule; tricky detection; pair attempts recorded on both ids.
Browser check of Continue, Keep practising, Move on, Tricky, pace change.

## Approaches considered

- **Gate in the session builder, derived from existing progress (chosen).** No
  new sync data, reuses the 3-day graduation the scheduler already has.
- Store an explicit "unlocked set" per learner: needs sync + migration, and
  adds nothing the derived rule can't do.
- Shrink sets to 3–5 names: fixes the daily load but not the "seen = done"
  advance, and breaks the existing 11-set layout learners now know.

## Left to the builder

Exact copy wording, tag styling, how the pair question is represented in
`ExerciseQuestion` (e.g. an optional `wordIds`), and distractor choice for pairs.
