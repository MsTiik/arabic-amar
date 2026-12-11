# Arabic AMAR — Full Site Audit (December 2026)

**Scope:** the whole site: UI, UX, information architecture, content accuracy, exercises and pedagogy, accessibility, progress/data safety, performance, SEO and code health.
**Method:** I read the code (~43k lines), ran lint, tests (170 pass), and the Level 2 validator (passes), ran scripted scans over `content/content.json` and the foundations data, clicked through the site locally at 1440px, checked the live site, and reviewed the existing phone screenshots.
**Baseline:** the site is already solid. There's good SRS logic, a careful Level 2 editorial process, tests, and tashkeel handled with care. This audit covers what still breaks, misleads, or slows learners down.

Each finding has:
- **ID**: severity plus number (`P0` = broken now, `P1` = high value, `P2` = polish)
- **Where**: file and line
- **Before / After**: what it is now and what it should be
- **Guard**: how to make sure the fix doesn't break anything (the test or check to add)

---

## 0. Top 10: fix these first

| # | ID | Problem | Why it matters |
|---|---|---|---|
| 1 | P0-1 | Qur'ān verse audio is blocked by the security policy on the live site | Every surah page's play button fails |
| 2 | P0-2 | Streaks and the daily goal reset at UTC midnight, not local midnight | Learners in Asia, the Middle East and the Americas lose streaks or get double days |
| 3 | P0-3 | iOS Safari can wipe all local progress after 7 days away | Silent total data loss for guest users |
| 4 | P0-4 | Numbers lesson is missing 11–19 (the parser drops the "Combined Teens" table) | A core lesson has a gap |
| 5 | P0-5 | Grammar errors in the hundreds (`ثَلَاثُمِائَةٌ` should be `ثَلَاثُمِائَةٍ`) | Teaches a wrong case ending |
| 6 | P0-6 | Lesson 10 "Verbs in the Classroom" has 0 words | Learners see a dead lesson; numbering skips 9 → 11 |
| 7 | P1-1 | "Mastered" means 5 correct answers in a row, even in one sitting | Mastery numbers are inflated and lose meaning |
| 8 | P1-2 | New words are quizzed before they are taught | First-session learners guess blind |
| 9 | P1-3 | Word and lesson counts disagree across pages (426 / 659 / 2148 words; 12 / 17 lessons) | Undermines trust |
| 10 | P1-4 | No Foundations entry in the phone tab bar | Phone users can barely find alphabet, tajweed or surahs |

---

## 1. P0: broken right now

### P0-1. Surah recitation audio is blocked in production
- **Where:** `next.config.ts:36` (CSP `media-src`), `src/data/quran/index.ts:42-46`, `src/components/surah-reader.tsx:158`, `src/components/lesson-notes.tsx:246`
- **Evidence:** on https://arabic-amar.vercel.app/read/surahs/1, tapping a verse's play button turns it into the red "unavailable" icon, and no MP3 request is made. The policy only allows `'self' blob: https://upload.wikimedia.org`, but `ayahAudioUrl()` points at `https://verses.quran.com/...`.
- **Before:** `media-src 'self' blob: https://upload.wikimedia.org`
- **After (recommended):** mirror every ayah the site uses into `public/audio/quran/SSSAAA.mp3`. The site already mirrors 16 of them; the 11 short surahs are about 100 more, a few MB. Then make `ayahAudioUrl()` return the local path. This also makes recitation work offline through the service worker.
- **After (quick fix, same day):** add `https://verses.quran.com` to `media-src`.
- **Guard:** add a test that every URL `ayahAudioUrl()` or the audio manifest can return is either same-origin or matches a host in the CSP `media-src`. Export the CSP list from one module so the test reads the real value.

### P0-2. Streak and daily goal use the UTC date
- **Where:** `src/lib/progress.ts:27-28`. `isoDate()` uses `toISOString().slice(0,10)`, and it feeds `todayIso()`, the streak, the daily rollover and `lastCorrectDay`.
- **Before:** a learner in Kuala Lumpur (UTC+8) gets a "new day" at 8am. A learner in New York who practises at 9pm is counted on tomorrow's date. Practising at 23:30 and again at 00:30 local time can land on the same UTC day (no streak bump), or skip one.
- **After:** use a local-date key:
  ```ts
  function isoDate(d = new Date()) {
    const y = d.getFullYear(), m = String(d.getMonth()+1).padStart(2,"0"), day = String(d.getDate()).padStart(2,"0");
    return `${y}-${m}-${day}`;
  }
  ```
  Keep `daysBetween` on calendar dates by parsing as `T00:00:00Z` on both sides, so daylight-saving changes can't produce 0.96-day gaps.
- **Migration:** existing `lastDay` values are UTC dates, so at most one day will be off once. Accept that, or grant one free freeze on first load after deploy.
- **Guard:** unit tests with `vi.setSystemTime` and `TZ=Asia/Kuala_Lumpur` and `TZ=America/New_York` around midnight. Also run `scheduleWord`'s `firstCorrectToday` logic through the same tests.

### P0-3. Guest progress can be silently wiped
- **Where:** `src/lib/progress.ts:62-90` (`loadFromStorage`), `:92-95` (`saveToStorage`)
- **Problems:**
  1. Safari and iOS delete script-written storage for sites not visited in 7 days (unless installed as a PWA). A guest who skips a week loses everything.
  2. Any JSON parse error, or `version !== 1`, returns `defaultProgress()`. The next action then **overwrites** the stored data with a blank record, so one corrupted write means permanent loss.
  3. `saveToStorage` has no `try/catch`. A full quota or private mode throws inside a click handler.
- **After:**
  - Call `navigator.storage.persist()` after the first completed session (this reduces Safari eviction).
  - On parse failure, copy the raw string to `arabic-amar:progress:corrupt:<timestamp>` before falling back, and never overwrite a key you failed to read.
  - Wrap `setItem` in `try/catch` and show a toast: "Progress couldn't be saved on this device."
  - Add **Export / Import progress** (a JSON download/upload) to `/sync`. It's cheap insurance for users who won't make an account.
  - After a learner's 3rd day, show a gentle banner: "Your progress lives only in this browser — sign in to keep it safe" (only when sync is configured).
- **Guard:** tests for a corrupt string, a wrong version and a `setItem` that throws. Assert that the original key is untouched or backed up.

### P0-4. Numbers lesson: 11–19 and the "combined" tables are missing
- **Where:** `content/content-qa.json` reports four parser warnings. `src/lib/parser.ts:1780` logs `Unknown table shape` for the **Combined Teens (11–19)**, **Combined Hundreds** and **Combined Thousands** tables.
- **Before:** the vocab bank has `eleven o'clock` but no "eleven". The Numbers lesson jumps from Units to Tens.
- **After:** teach the parser this table shape (the header row *is* the first data row: `[TEENS (11 - 19), ١١, أَحَدَ عَشَرَ, aḥada ʿashara, Eleven]`). The category becomes `TEENS (11 - 19)`, with 9 entries and `numericValue` 11–19.
- **Guard:** make `parserWarnings > 0` **fail the build** (it's already marked `severity: "error"` in the QA report but doesn't block). Add a test that Numbers contains `numericValue` 11 through 19.

### P0-5. Accuracy errors in Numbers and Time
These are standard, uncontroversial fixes. Correct them in the source document too, because the build re-imports it.

| Where | Before | After | Why |
|---|---|---|---|
| Hundreds vocab ×7 | `ثَلَاثُمِائَةٌ` … `تِسْعُمِائَةٌ`, translit `thalāthu-miʾa(tun)` | `ثَلَاثُمِائَةٍ` … `تِسْعُمِائَةٍ`, `thalāthu-miʾatin` | `مِائَة` is the second term of an iḍāfa, so it is genitive: *-in*, not *-un* |
| Rule "Hundreds", result line | `thalāthumiʾatun (not thalathatuiʾatun)` | `thalāthu-miʾatin (not thalāthatu miʾatin)` | Wrong case, and the "not" form has a typo |
| Rule "Compound Hundreds", example 348 | `ثَلَاثُمِائَةٌ وَثَمَانِيَةٌ وَأَرْبَعُونَ` | `ثَلَاثُمِائَةٍ وَثَمَانِيَةٌ وَأَرْبَعُونَ` | Same reason |
| Time: `دَقيقَة` | "Minutes Past (for 11–59 minutes past)" | `دَقِيقَةٌ`: "minute (singular), used after 1 and after 11+" | The gloss is plural but the word is singular |
| Time: `دَقائِق` | "Minute Past (for 1–10 minutes past)" | `دَقَائِقُ`: "minutes (plural), used after 3–10" | Singular and plural glosses are swapped; 1 and 2 don't take `دَقَائِق` |
| Time: `دَقيقَتان` | translit `daqīqataan`, gloss `(exactly) "Two minutes past"` | `دَقِيقَتَانِ`, `daqīqatāni`, "two minutes (dual)" | Translit typo and partial tashkeel |
| Time: `رُبع`, `نِصف` | missing sukūn | `رُبْعٌ`, `نِصْفٌ` | Matches the site's own fully-vowelled standard |
| Time: hours | `الواحِدَةُ`, `الخامِسَةُ` … | `الْوَاحِدَةُ`, `الْخَامِسَةُ` … | Missing sukūn on the lām and fatḥa before alif, inconsistent with the rest of the site |

### P0-6. "Verbs in the Classroom" (Lesson 10) has 0 words
- **Where:** `content/content.json` → lesson `10` has `vocabIds: []`. Its words exist only inside the rule table `lesson-verbs-in-the-classroom__verb-forms__…`.
- **Before:** `/practice` lists lessons 1–9 then 11 (10 is filtered out). The lesson page shows "0 words". The homepage's "Next lesson" logic can never point there.
- **After:** derive vocab entries from the verb-forms table (past, present, command, verbal noun as one "verb card", the same model Level 2 uses), or explicitly route Lesson 10 to `/levels/level-2/actions-in-context`. Never show a 0-word lesson.
- **Guard:** a content test that every lesson has more than 0 vocab or an explicit `redirectTo`.

### P0-7. Factual and tajweed errors in Foundations
| Where | Before | After |
|---|---|---|
| `src/data/foundations/alphabet.ts:299` (ḍād) | "the Qur'ān is called 'lughat ad-ḍād'" | "Arabic is called *lughat aḍ-ḍād*, 'the language of the ḍād'" (it names the language, not the Qur'ān; the translit should also assimilate: *aḍ-ḍād*) |
| `tajweed.ts:377` (conditional weight) | "ر is heavy with fatḥa or ḍamma (رَ رُ رْا)" | "(رَ رُ, and رْ after a fatḥa or ḍamma)". `رْا` is not a valid form, and rā' with sukūn needs its own rule (it follows the letter before it) |
| `tajweed.ts:108` (greater qalqalah) | "…the last letter you stop on at the end of an ayah" | "…whenever you **stop** on a qalqalah letter (end of an āyah or any pause)" |
| `tajweed.ts:81` (lesser qalqalah) | "just a quick 'uh' sound" | "a short echo with no added vowel. Don't let it turn into 'uh', 'ih' or 'ah'." Teachers actively correct the "uh" habit |
| `tajweed.ts` (idghām) | no exception given | Add: "Idghām only happens across two words. Inside one word the nūn stays clear: دُنْيَا، بُنْيَان، صِنْوَان، قِنْوَان." This is a standard exception, and learners *will* meet دُنْيَا |
| `alphabet.ts` (alif example) | `اللَّه` | Use a word where alif is clearly a long vowel, e.g. `قَالَ` (*qāla*), or show hamza separately with `أَحَد`. The alif in `اللَّه` is a silent connecting alif, so it's a misleading first example |
| `alphabet.ts` (nūn example) | `nabī` | `nabiyy` (the shadda must show in translit, as elsewhere on the site) |

### P0-8. Wrong accessible name on every quiz audio button
- **Where:** `src/components/exercise-runner.tsx:710-713` (and the second `SpeakerButton` around `:776`)
- **Before:** `label={question.prompt}`, so a screen reader announces "Play pronunciation of **What does this word mean?**"
- **After:** `label={question.promptHint ?? question.audioArabic ?? question.promptArabic}`, giving "Play pronunciation of raʾs".
- **Guard:** a component test asserting the label never equals `question.prompt`.

---

## 2. Content accuracy and consistency (P1)

Results from scripted scans of all 426 Level 1 entries and the foundations data.

### 2.1 Transliteration slips (12 entries)
The editorial standard in `docs/level-2-content-audit.md` says to use ā/ī/ū and never "oo"/"ee". These entries break it:

| Arabic | Before | After |
|---|---|---|
| بَرْسِيمٌ | barseem | barsīm |
| قَارَّةٌ / قَارَّاتٌ | qaarrah / qaarraat | qārrah / qārrāt |
| دَقِيقَتَانِ | daqīqataan | daqīqatāni |
| مِمْسَحَة / مَمَاسِح | mimsahah / Mamāsiḥ | mimsaḥah / mamāsiḥ |
| خَرِيطَة / خَرَائِط | kharitah / khara'it | kharīṭah / kharāʾiṭ |
| بَائِع | bā'iʿ | bāʾiʿ (use ʾ, not a straight apostrophe) |
| حَبَّة بَازِلَّاء | ḥabbat bāzilā' / bāzillāʾ | ḥabbat bāzillāʾ / bāzillāʾ |
| اللَّه / — | english "Allah / God / —" | Remove the stray "/ —" placeholders (they render on cards) |
| لِيبْيَا | Lībiyā | Lībyā (the Arabic has sukūn on bā') |

**Systemic issue:** inconsistent case-ending notation. Some entries use `ṣifr(un)` and `ithnān(i)`, others `raʾsun` and `wāḥidun`, others nothing (`sāʿah`). Pick one rule for headwords. I recommend **pausal form in translit** (`raʾs`, `wāḥid`, `sāʿah`) with the full form available on tap. Then apply it everywhere with a script.

**Guard:** add a content-QA rule that flags `oo|ee|aa|ii|uu`, straight `'`, and `/ —` in pronunciation and English fields.

### 2.2 Arabic lesson titles
| Lesson | Before | After |
|---|---|---|
| 1 Body Parts | جسم للإنسان | جِسْمُ الْإِنْسَانِ |
| 2 Numbers | الرقم ("the digit", singular) | الْأَعْدَادُ |
| 3 Time | الساعة | الْوَقْتُ (or keep السَّاعَةُ but vowel it) |
| 6 Entities | الكائنات | الْكَائِنَاتُ |
| 7–8 | التَّعارُف | التَّعَارُفُ |
| 10 | الأفعال في حُجْرَةِ الدِّرَاسَةِ | الْأَفْعَالُ فِي حُجْرَةِ الدِّرَاسَةِ |

### 2.3 Tashkeel consistency
The site mixes `ال` with and without sukūn (`العِرَاقُ` vs `الْقَمَر`), and country names with and without case endings (`بَاكِسْتَان` vs `اليَابَانُ`). Decide on one rule ("lām of al- always carries sukūn before moon letters; headwords use pausal endings or none"). Then normalise in `src/lib/post-process.ts` so source-document drift can't reintroduce it.

### 2.4 Category labels shown in raw document caps
`ZERO(0)`, `HUNDREDS(100 - 900)`, `UNITS (1 - 9)`, `HEAD`. Normalise to sentence case with proper spacing ("Zero", "Hundreds (100–900)") in the parser output.

### 2.5 Days of the week: ordering exercise
- **Where:** `src/lib/exercises.ts:334`, and `weekdayIndex` (Sunday = 7)
- **Before:** "Put the days of the week in order, starting from Monday."
- **After:** start from **Sunday** (`الْأَحَد` = "the first", `الِاثْنَيْن` = "the second" …). Add a one-line tip on the lesson page: "Most day names are numbers: aḥad = one, ithnān = two, thalātha = three…". This turns memorising into understanding.

### 2.6 Names of Allah: state the source list
The data has 99 entries that **include اللَّه and omit الْأَحَد**. Several well-known lists (including common printings of the Tirmidhī narration) include الْأَحَد and don't count اللَّه. Neither choice is "wrong", but it should be **explicit**. Add a line to the collection page ("This list follows …") and have it confirmed by your teacher or scholar. Also standardise translit: `Mālik ul-Mulk` → `Māliku l-Mulk`, `Dhū al-Jalāli` → `Dhū l-Jalāli`, and add sukūn to `الأَوَّل` / `الآخِر`.

### 2.7 Level 2 small inconsistencies
- Verb cards: "Opposite" sometimes shows the **past** (`اِنْخَفَضَ`) on a card headed by the present (`يَرْتَفِعُ`). Show the opposite in the same form as the headword.
- Gender tags show only `مذكر` / `مؤنث`, unvowelled. Beginners can't read them yet. Use `m. مُذَكَّر` / `f. مُؤَنَّث`.

---

## 3. Learning design and exercises (P1)

### 3.1 "Mastered" is too easy to reach
- **Where:** `src/lib/progress.ts:148-154` (`masteryFromProgress`), called at `:411`
- **Before:** mastery 3 ("mastered") = 5 correct in a row, which can all happen within one session, while the SRS (`scheduleWord`) correctly needs 3 separate days before graduating.
- **After:** derive mastery from the SRS state:
  - `0 new`: no attempts
  - `1 learning`: attempted, not graduated
  - `2 familiar`: graduated (`learningReps ≥ 3`)
  - `3 mastered`: graduated **and** `intervalDays ≥ 21`

  Existing users' numbers will drop. Announce it once: "We made 'mastered' mean long-term memory."
- **Guard:** update `tests/lib/progress*.test.ts` so 5 same-day correct answers never yield mastery 3.

### 3.2 Teach before you test
- **Before:** a brand-new learner's first card in "Today's session" is a 4-option quiz on a word they've never seen (verified: `رَأْس` → Face / Head / Eye / Tongue).
- **After:** the first time a word appears in any session, show an **intro card**: Arabic + audio autoplay + translit + meaning + example. Then quiz it 2–3 cards later in the same session ("interleaved intro"). The "Add new words" deck already previews; make that the default behaviour for unseen words in every mixed session.

### 3.3 Better feedback on wrong answers
- **Before:** "Not quite — keep going. Answer: Head."
- **After:** show the full card (Arabic, translit, audio button, meaning), and if the chosen option is a confusable word, show both: "You picked **وَجْه** (face). **رَأْس** is head." Re-ask the missed word at the end of the session (a short in-session relearn loop), and include it in tomorrow's due list (the SRS already does that part).

### 3.4 Typing transliteration is too strict
- **Where:** `src/lib/exercises.ts:338-360` (`normalizeAnswers`)
- **Add tolerance for:** doubled vowels for long vowels (`kitaab` → `kitab`), `ee`/`oo`, hyphens and spaces (`al-kitab` = `alkitab` = `al kitab`), `3` for ʿ and `2` for ʾ (very common learner habit), and one-character typos for words of 6+ letters (Levenshtein ≤ 1, shown as "Almost — watch the spelling").
- **Guard:** table-driven tests of accepted and rejected inputs.

### 3.5 Session design
- Tell the learner the session length and mix up front: "12 cards · 4 reviews · 8 new."
- End-of-session screen: words learned, words to revisit (tap to hear), streak status, one clear next action ("Continue Body Parts" or "Done for today ✓").
- Add **listening** questions (hear audio → pick the Arabic or the meaning) for words with audio. The audio is already there, and this is the biggest missing skill.
- Add a **reverse-direction** quiz (English → Arabic) once a word is "familiar", not before.

### 3.6 Too many overlapping daily concepts
Home has "**Today's path**" (4 steps) and "Start today's path". Practice has "**Today's session**" (12 cards). Then there's the daily goal (20 cards) and quick decks. Learners can't tell which one "counts".
- **After:** one concept, **"Today's lesson"**: a single button on Home that runs reviews → weak words → new words → next lesson segment, sized to the daily goal. Practice becomes the "free play" library.

### 3.7 Level 2 decks are too big
"Home and Places" is 181 cards in one deck. Split by sub-lesson (Bayt to Masjid, Khalid's house, Lesson 14, Lesson 15…) to match the unit page's own cards, and show progress per sub-deck.

---

## 4. UX and information architecture (P1)

### 4.1 Counts that disagree
| Place | Shows | Source |
|---|---|---|
| Home hero | 0 / **659** words mastered, "1 of **17** lessons covered" | study content (L1 + L2 merged) |
| Home "Choose your course" | **426** words · **12** lessons | `src/app/page.tsx:31,39` uses raw `content.vocab` / `content.lessons` |
| Level 2 card | 0 / **74** words | filters `content.vocab` by L1 topic slugs |
| Practice, Level 2 decks | 27 + 71 + 181 + 52 + 29 = **360** cards | L2 deck builder |
| Vocabulary bank | 11 / **2148** words | everything, including verb forms |

- **After:** one `getCourseStats()` that returns `{ level1Words, level2Words, totalLearnableWords, lessons }`, used everywhere. Label the vocab bank figure as "entries" if it counts forms.
- "1 of 17 lessons covered" with 0 words practised is wrong. "Covered" should require at least one practised word.

### 4.2 Phone navigation hides Foundations
- **Where:** `src/components/tab-bar.tsx:9-15`. The tabs are Home, Lessons, Vocab, Grammar, Practice, and the top nav is `hidden md:flex`.
- **After:** use 5 tabs: **Home · Learn** (Lessons + Levels) **· Read** (Foundations + Surahs) **· Practice · More** (Vocab, Grammar, About, Sync, settings). Grammar and Vocab are reference tools, so they fit under "More" or "Learn".

### 4.3 "Welcome back" for first-time visitors
- **Where:** `src/components/dashboard-hero.tsx:77`
- **After:** with no attempts, show "Welcome" plus a 3-step first-run card: 1) Choose your starting point (I can't read Arabic yet → Foundations; I can read → Level 1); 2) Set a daily goal (5 / 10 / 20); 3) Start. This decision is the most important one for retention, and it's currently implicit.

### 4.4 Topbar overload
The desktop topbar has streak, freezes, sync, goal bar, a **bell icon that is actually "Mute answer sounds"**, theme and About. The bell universally means "notifications".
- **After:** move sound and theme into a single settings popover (gear icon). Merge the two sound controls (topbar "answer sounds" and the in-deck "Pronunciation On") into that one settings panel with two clear switches.

### 4.5 Vocabulary bank: search is below the fold
A large Names of Allah promo and the "Top Qur'ānic words" panel push the search box down about 450px. Put search first, and make the promos compact chips below the filters. Also add `/` to focus search and keep the query in the URL (`?q=`) so results are shareable.

### 4.6 "Reset progress" sits on the Home page
It's one tap from the main dashboard, and for signed-in users the next sync merge (`mergeProgress` takes the **max** streak and newest words) will likely **bring the progress back**, which is confusing. Move it to Settings or Sync, make it require typing "reset", and for synced users either reset the cloud copy too or say clearly that it only affects this device.

### 4.7 Practice page grouping
"Foundations drills — not from the lessons" includes **Verb families** (a Level 2 topic). Move Verb families into the Level 2 decks section. Rename "Quick decks" to "Mixed practice".

### 4.8 Missing pages
- A custom `not-found.tsx` with search and links. Currently it's the default Next 404.
- An `error.tsx` boundary with a "Report this" mailto prefilled with the URL.

---

## 5. UI and visual design (P2, but high perceived quality)

1. **Qur'ān text should be right-aligned and use a muṣḥaf font.** In the surah reader, verses sit on the left edge of the card. RTL lines should start at the right. Add `text-right` / `text-start` with `dir="rtl"` on the verse container. Use an Uthmānī font (e.g. KFGQPC Uthmanic Hafs or Amiri Quran) **only for Qur'ān text**, and keep Noto Naskh for lessons. Add āyah-end markers (`۝` plus the number in Arabic-Indic digits).
2. **One global "Show transliteration" toggle** per surah (remembered per user), instead of one button per verse.
3. **Lesson hero Arabic title alignment:** on `/topics/*` the Arabic title floats centred under the English title. Align it to the right edge of the hero, or put it on the same line, as on the Level 2 hero.
4. **Type scale for Arabic:** in the quiz the Arabic prompt is huge (good), but card Arabic and English translit compete. Make translit `text-sm italic text-muted` everywhere for one consistent hierarchy: Arabic, then meaning, then translit.
5. **The matching exercise** puts "Column ٢" on the left and "Column ١" on the right (RTL order inside an LTR page). Label them "Arabic" and "English" instead of numbers, or mirror the whole grid with `dir="rtl"` so the order reads naturally.
6. **Theme colour mismatch:** `layout.tsx` `themeColor: #1f4451` vs `manifest.ts` `theme_color: #3e5f6d`. Pick one so the installed app's status bar matches.
7. **Empty states:** the "Accuracy —" tile and the "0/99 known" badge look broken on day one. Replace them with an encouraging prompt ("Answer 5 cards to see your accuracy").

---

## 6. Accessibility (P1)

1. **Arabic text without `lang="ar"`:** on `/topics/body-parts`, **37 of 61** Arabic text nodes have no `lang="ar"` ancestor (gender chips, the brand `ع`, rule tables). Screen readers then read Arabic with an English voice. Route every Arabic string through `ArabicText` (or `MarkedArabic`), and add an ESLint rule or test that flags raw Arabic literals in JSX outside those components.
2. **P0-8** (the wrong speaker labels) above.
3. **Answer feedback** should be announced: wrap the correct / not-quite banner in `role="status" aria-live="polite"`. One status region exists at `exercise-runner.tsx:499`; confirm the MCQ feedback uses it.
4. **Keyboard play:** number keys 1–4 to pick an option, Enter for Continue, Space to replay audio. This is cheap to add and power users love it.
5. **Colour-only states:** correct and wrong currently use green and red borders. Add ✓ and ✗ icons inside the chosen option, for colour-blind users.
6. **`prefers-reduced-motion`:** already handled in `globals.css` (3 blocks). Just confirm the JS-driven hide-on-scroll header in `topbar.tsx` also respects it, since CSS media queries don't stop the JS toggle.

---

## 7. Performance, SEO and reliability (P2)

1. **Audio manifests ship to every page.** `src/lib/audio.ts` imports `audio-manifest.json` (132 KB), `audio-local.json` (21 KB) and `audio-review.json` (5 KB), and it's pulled in by the client `SpeakerButton`, which is used almost everywhere. Build a slim map at build time (`{ key: url }` for playable entries only, likely under 30 KB), or resolve URLs on the server and pass `url` as a prop.
2. **No `sitemap.ts`, `robots.ts`, or Open Graph metadata.** Shared links (WhatsApp is common for this audience) show no preview. Add `openGraph` and `twitter` in `layout.tsx`, a generated OG image, and per-page `generateMetadata` for surahs and lessons ("Learn Al-Fātiḥah word by word").
3. **`/admin/content-health`** should carry `robots: { index: false }`.
4. **Build hygiene:** parser warnings should fail `prebuild` (see P0-4). The dev log shows a React missing-`key` warning in `TopicTabs` (passed from `src/app/topics/[slug]/page.tsx:56`).
5. **`npm run typecheck`** errors while `next dev` is running because it reads stale `.next/dev/types`. Either exclude `.next/dev` from `tsconfig.json` `include`, or document "stop dev before typecheck".
6. **Repo clutter:** `desk-*.png`, `phone-*.png`, `audio-review.html`, `test-plan.md`, `test-report.md` and `tsconfig.tsbuildinfo` sit at the root. Move them to `docs/` or delete them, and git-ignore `tsbuildinfo`.

---

## 8. Implementation plan (ordered so nothing breaks)

Each phase is one PR. Run `npm run lint && npm run typecheck && npm test && npm run content:level2:validate && npm run build` before each merge, per `AGENTS.md`.

**Phase 1: hotfixes (1 day, zero design change)**
P0-1 (quick fix: add `verses.quran.com` to the CSP), P0-2 (local date), P0-3 (backup-on-corrupt, try/catch, `storage.persist()`), P0-7 (foundations text), P0-8 (speaker labels), P0-5 (number and time corrections, in both the source doc and `post-process.ts`).

**Phase 2: content pipeline hardening (2–3 days)**
Parser support for the teens and combined tables (P0-4), Lesson 10 vocab (P0-6), build fails on parser warnings, content-QA rules for translit and placeholders (2.1), title and tashkeel normalisation (2.2–2.4), weekday order (2.5), Names of Allah source note (2.6). Mirror all ayah audio locally (the full P0-1 fix).

**Phase 3: learning engine (3–5 days)**
SRS-based mastery (3.1) with a one-time notice, intro cards (3.2), richer feedback plus an in-session relearn loop (3.3), lenient typing (3.4), session summary and listening questions (3.5).

**Phase 4: IA and UX (3–4 days)**
Single stats source (4.1), new tab bar (4.2), first-run onboarding (4.3), settings popover (4.4), vocab search first (4.5), safer reset (4.6), practice regrouping (4.7), 404 and error pages (4.8), one "Today's lesson" (3.6), split L2 decks (3.7).

**Phase 5: polish (2–3 days)**
Surah reader typography and alignment, a global translit toggle, accessibility sweep (section 6), slim audio map, OG and sitemap, repo cleanup.

### Regression guards to add (summary)
- CSP ↔ audio host test (P0-1)
- Timezone-midnight streak tests (P0-2)
- Corrupt-storage tests (P0-3)
- "Every lesson has more than 0 vocab" and "Numbers has 11–19" (P0-4, P0-6)
- Content QA: no `oo|ee|aa`, no straight apostrophes, no `/ —` (2.1)
- Mastery never reaches 3 in one day (3.1)
- Speaker label ≠ prompt (P0-8)
- Arabic literal outside `ArabicText` lint/test (6.1)
- Single `getCourseStats()` snapshot test (4.1)

### Before you ship Phase 3
Changing mastery and the session flow affects every existing user's numbers. Ship it behind a flag first, or with a one-time in-app note, and watch the PostHog session-completion rate for a week before and after.
