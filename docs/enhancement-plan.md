# Enhancement plan: get Arabic Amar growing again

Written 22 December 2026, from PostHog data and a read of the code at `b961201`.
Visitor figures corrected the same day: the first version counted some people more than once (see "What this is based on").

**The plan in one line:** one short lesson, one link, shared once a week.

**Status:** proposed. Nothing below is built yet.

---

## 1. What is going wrong

The app is not getting worse. Fewer people are being sent to it, and little brings them back.

| | Before | Latest |
|---|---|---|
| New visitors | 81 (9–29 Nov) | **19** (30 Nov–20 Dec) |
| Practised on their first day | 37 of 81, 46% (9–29 Nov) | **9 of 19, 47%** (30 Nov–20 Dec) |
| New learners who practised again within 7 days | 14 of 27, 52% (started 9–15 Nov) | **8 of 29, 28%** (started 16 Nov–13 Dec) |

### Why

1. **Growth depends on shared links, and sharing isn't regular.** From 12 Oct to 20 Dec, 128 of 155 new visitors (83%) arrived with no referrer, which usually means WhatsApp or a typed address. Bursts of new visitors came around new lessons (30 Sep, 25–26 Oct, 11–12 Nov).
2. **A shared link sells itself badly.** The site has no preview image or preview text. Most people land on the homepage, which greets first-time visitors with "Welcome back".
3. **Many people never start.** 77 of the 155 new visitors (50%) have never practised.
4. **Long sessions lose people.** Sessions started 25 Sep–22 Dec:

   | Cards in session | Finished |
   |---|---|
   | Up to 12 | 85% |
   | 13–25 | 74% |
   | 26–60 | 70% |
   | Over 60 | 44% |

   Topic links build the whole topic as one session. "Getting to know each other" is 128 cards and Level 2 "Home and Places" is 181.
5. **Nothing calls people back.** The code has no reminders and no share button.

### What this is based on, and how sure we are

- The numbers are small. Treat them as direction, not proof.
- People are counted after cleaning. A few people's browsers forget them between visits, so PostHog counts each visit as someone new. Those repeats are merged and crawlers are left out. The matching is by device, so the figures are close estimates. The PostHog dashboard still shows the higher, uncleaned counts.
- The link between new lessons and bursts is a pattern. It has not been tested.
- The course may be on a break, which would explain part of the December drop. See the open questions.
- Return rates on iPhone are probably understated, because Safari can clear a site's storage after 7 days away and the same person then counts as new.

---

## 2. Targets

Measured over the first three full weeks (Monday to Sunday) after the first weekly share.

| Measure | Baseline | Target |
|---|---|---|
| New visitors in three weeks | 19 (30 Nov–20 Dec) | 75 or more |
| New visitors who practise on day one | 47% (30 Nov–20 Dec) | 60% or more |
| New learners back within 7 days | 28% (started 16 Nov–13 Dec) | 40% or more |
| Lesson-link sessions finished | none yet | 85% or more |

The visitor target is close to the best three weeks since mid-October (81, 9–29 Nov). The return target sits between the latest figure and the 52% reached by learners who started 9–15 Nov. Measure both with the same cleaned count, not the PostHog dashboard.

---

## 3. The work

Each phase is its own pull request. Phases 0 and 1 come first. Phase 3 has a part that waits for results.

### Phase 0: quick fixes (small)

**0.1 Unblock Qur'an verse audio.** On the live site every verse play button fails, because the security policy does not allow the audio host. This is P0-1 in `docs/site-audit-2026-12.md` and is still open.
- `next.config.ts`: add `https://verses.quran.com` to `media-src`.
- Add a test that every host used by `ayahAudioUrl()` (`src/data/quran/index.ts`) is allowed by the policy.
- *Done when:* a verse plays on `/read/surahs/1` on the live site.

**0.2 Give every link a preview.**
- `src/app/layout.tsx`: add `metadataBase`, `openGraph` and `twitter`.
- Add a default 1200×630 `src/app/opengraph-image.png` with alt text.
- *Done when:* the homepage link shows a title, a sentence and an image in WhatsApp.

**0.3 Greet first-time visitors properly.**
- `src/components/dashboard-hero.tsx`: show "Welcome back" only when `isReturningLearner(progress)` is true (it already exists in `src/lib/whats-new.ts`).
- First-time visitors get one sentence on what the site is and one main button that starts a 10-word session.
- Wait until saved progress is readable before choosing, so returning learners never see the first-time version flash up.

### Phase 1: lesson links (medium, the main piece)

A **pack** is 8–12 words from one lesson, with its own address, such as `/start/family`.

**1.1 Define packs.**
- New file `src/data/lesson-packs.ts`: slug, title, lesson number, card IDs and a ready-made share message.
- Packs only point to cards that already exist, so saved progress carries over. If a pack ever needs a new Level 2 word, it must go through `getLevelTwoVocabularyEntries()` as `AGENTS.md` requires.
- Test: every card ID exists, every pack has 8–12 cards, and slugs are unique.

**1.2 Build the pack page.**
- New route `src/app/start/[pack]/page.tsx`, pre-rendered for every pack.
- It uses a path rather than `/practice?topic=…` so that each pack can have its own title and preview.
- It opens straight into the session: no homepage, menu or sign-in first.
- Teach before testing: show each word first, then ask about it. `ExerciseRunner` already supports intro cards and re-asking missed words (built for Names of Allah), so reuse that.
- An unknown pack address shows a helpful page that links to Practice.

**1.3 Give each pack its own preview.**
- Title, "10 words, about 3 minutes" and one large Arabic word.
- Test the Arabic early. If generated images break joined, right-to-left letters, use ready-made PNG files instead.

**1.4 Add a share button.**
- On the pack's end screen and on lesson pages. Use the phone's share sheet, with "Copy link" as the fallback.
- Shared links carry `utm_source=share` and `utm_campaign=<pack>`. The weekly class message uses `utm_source=whatsapp`.

**1.5 Shorten every other long session.**
- `src/components/practice-client.tsx`, `buildUrlDeck()`: cap topic sessions at 12 cards, choosing due and unseen words first. The end screen offers "Next 12".
- Keep a "Practise all" choice for people who want the full set.

**1.6 Track it.** In `src/lib/analytics.ts`:
- Fill in `lesson_id` for packs. The field exists but is never sent today.
- Add `lesson_shared` with the pack and where the button was.
- Record sign-ins made through the emailed link. Today `sync_signed_in` only fires when someone types the code.

*Done when:* on an iPhone, tapping a pack link in WhatsApp shows the first word with one tap, and the session appears in PostHog under the right pack.

### Phase 2: share one lesson a week (no code)

Lessons 19–27 are already on the site as two large pages with 152 cards between them. That is enough for about 15 packs, so share them one at a time instead of announcing everything at once.

Suggested first eight. All of them can be built from cards that already exist. Check the order against what the class is covering.

| Week | Pack | Example words |
|---|---|---|
| 1 | The family | mother, father, brother, sister |
| 2 | Jobs, part 1 | doctor, nurse, pharmacist, engineer |
| 3 | Jobs, part 2 | judge, lawyer, journalist, translator |
| 4 | Where people work | hospital, court, bank, market |
| 5 | Schools and subjects | primary school, reading, geography |
| 6 | Colleges | medicine, engineering, Islamic law |
| 7 | The twelve pronouns | he, she, we, you two, they |
| 8 | Classroom verbs | to write, to read, to understand |

Two topics from these lessons are not flashcards yet: verbs changed for each pronoun, and commands (Lessons 25 and 26). They need new cards before they can become packs.

Post on the same day each week, ideally just after class, to the class WhatsApp group:

> This week's Arabic: **the family** 👨‍👩‍👧
> 10 words, about 3 minutes, no sign-up.
> [link]

Ask the teacher to post it or mention it if possible. One link per message.

### Phase 3: bring people back (medium)

People who finished four or more sessions on their first day came back within 7 days 48% of the time (22 of 46). Those who finished one came back 11% of the time (2 of 19). Keen people do more anyway, so this shows where to test, not what causes it. (Learners who started 25 Sep–14 Dec.)

**3.1 Offer one more short session.** Build this with Phase 1.
- The end screen currently offers "Run again" and "Back to practice".
- Make the main button a next step: "5 more words", or "Review the 3 you missed". Use the existing `completionExtra` slot in `ExerciseRunner`, or extend it.
- Then say what comes next: "4 words are ready to review tomorrow."

**3.2 Reminders.** Only build this if visitors recover but returns do not (see section 4).
- Start with email. Sign-in already uses it, and phone notifications on iPhone only work once the site is on the home screen.
- Ask after a finished session, never on arrival: "Email me tomorrow's words?"
- One email the next day, then at most one a week. Clear consent and one-tap unsubscribe.
- This needs an email service and a scheduled job, so agree the cost and privacy wording first.

### Phase 4: search basics (small, slow to pay off)

Google and ChatGPT sent 21 of the 155 new visitors (12 Oct–20 Dec), and 3 of them practised. It's worth setting up, but it isn't the growth plan.

- Add `src/app/sitemap.ts` and `src/app/robots.ts`. Both addresses return 404 today.
- Add descriptions to topic, lesson and surah pages. Topic pages only set a title.
- Stop `/admin/content-health` from being indexed.
- Add the site to Google Search Console and submit the sitemap.
- Put a "Practise these words" button near the top of lesson and grammar pages.

**Before moving to a custom domain:** guest progress is saved in the browser for `arabic-amar.vercel.app` only. A new domain would look like a wipe to every guest, so it needs a plan for carrying progress over.

---

## 4. How we decide what to do next

Check after three full weeks of sharing.

| What we see | What it means | Next step |
|---|---|---|
| Visitors up, returns up | The plan works | Keep the weekly rhythm and make more packs |
| Visitors up, returns flat | People like the link but forget the app | Build reminders (3.2) |
| Visitors flat, links shared every week | The class group is used up | Find new groups: other AMAR classes, mosques, study circles |
| Visitors up, first-day practice down | The pack page is losing people | Fix the first screen before anything else |

Compare complete weeks only, and don't judge a change on less than three weeks.

---

## 5. Not now

- **More features or another redesign.** First-day practice is holding steady at just under half. The bigger drop is in arrivals and returns.
- **Search as the main plan.** Too slow, and search visitors rarely practise.
- **Announcing all of Lessons 19–27 at once.** It uses nearly four months of weekly reasons to visit in one message.
- **Required sign-up.** It would block the quick start that the lesson links depend on.

---

## 6. Open questions

1. Was the link shared with the class around 11–12 November? If so, that supports the weekly plan.
2. Is the class on a break now? If so, start sharing when it resumes.
3. Who posts the weekly message, and on which day?
4. Do the eight suggested packs match the order the class is following?

---

## 7. Checks before each merge

```bash
npm run lint
npm run typecheck
npm test
npm run content:level2:validate
npm run build
```

- Read the matching guide in `node_modules/next/dist/docs/` before changing metadata, routes or preview images.
- Test each pack link on a real iPhone and Android phone, opened from WhatsApp.
- Merging to `main` deploys to the live site.

## 8. Order of work

- [ ] 0.1 Verse audio
- [ ] 0.2 Default link preview
- [ ] 0.3 First-time greeting
- [ ] 1.1–1.3 Packs, pack page and previews, starting with the first three packs
- [ ] 1.4 Share button
- [ ] 1.6 Tracking (must be live before the first share)
- [ ] 3.1 "5 more words" end screen
- [ ] First weekly share
- [ ] 1.5 Shorter topic sessions
- [ ] Remaining packs, one or more ahead of each week
- [ ] Phase 4 search basics
- [ ] Three-week check, then decide on 3.2
