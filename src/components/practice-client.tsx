"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import {
  AlertTriangle,
  CalendarClock,
  Keyboard,
  Layers,
  Link2,
  PenLine,
  Play,
  Puzzle,
  Search,
  Shuffle,
  Sparkles,
  Star,
  VenusAndMars,
} from "lucide-react";

import {
  attemptsToRecord,
  makeClozeDeck,
  makeConnectingLettersDeck,
  makeFillBlankDeck,
  makeFlashcardDeck,
  makeGenderQuizDeck,
  makeMatchPairsDeck,
  makeMultipleChoiceDeck,
  makeOrderingDeck,
  makeWhichLetterDeck,
} from "@/lib/exercises";
import {
  DEFAULT_NEW_WORD_SOURCE,
  getDueStudyWordIds,
  getMistakeWords,
  getNewWordIds,
  getWeakWordIds,
  progressActions,
  topicProgressFraction,
  useProgress,
} from "@/lib/progress";
import type {
  ExerciseDeck,
  GrammarRule,
  Lesson,
  Topic,
  VocabEntry,
} from "@/lib/types";
import { ExerciseRunner } from "@/components/exercise-runner";
import { NamesOfAllahNudge } from "@/components/names-of-allah-nudge";
import { NamesOfAllahSessionEnd } from "@/components/names-of-allah-session-end";
import {
  buildNamesOfAllahSessionDeck,
  getNamesPlan,
  hasStartedNames,
  isStaleNamesPracticeUrl,
  NAMES_OF_ALLAH_SET_COUNT,
  NAMES_OF_ALLAH_TOPIC_SLUG,
  namesPlanSummary,
  namesSessionHref,
  parseNamesSessionMode,
  type NamesSessionMode,
} from "@/lib/names-of-allah";
import { useNamesPace } from "@/lib/names-pace";
import { getLessonIdentity } from "@/lib/lesson-identity";
import { countReadyTomorrow, nextStepLabel, planNextStep } from "@/lib/next-step";
import { countWaiting, SESSION_CARD_LIMIT, shortSession } from "@/lib/session-size";

interface Props {
  vocab: VocabEntry[];
  topics: Topic[];
  lessons: Lesson[];
  rules: GrammarRule[];
}

export function PracticeClient(props: Props) {
  return (
    <Suspense fallback={<div className="text-sm text-muted-foreground">Loading…</div>}>
      <PracticeInner {...props} />
    </Suspense>
  );
}

const noopSubscribe = () => () => {};
/** False during server render and hydration, true once stored progress is readable. */
function useProgressReadable(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/** `?set=N` (1–11) as a 0-based index; anything else means "Continue". */
function parseNamesSetParam(raw: string | null): number | undefined {
  if (!raw || !/^\d+$/.test(raw)) return undefined;
  const n = Number(raw);
  return n >= 1 && n <= NAMES_OF_ALLAH_SET_COUNT ? n - 1 : undefined;
}

/**
 * Identity of the URL deck. For the Names deck the one-shot `mode`/`set` are
 * left out: once the deck is built the URL is swapped for the plain Names
 * href, and that swap must not remount the session or rebuild its deck.
 */
function urlDeckKeyOf(
  deckParam: string | null,
  topicSlug: string,
  kindParam: string,
  namesSetIndex: number | undefined,
  namesMode: NamesSessionMode | undefined,
  fullTopic: boolean,
): string {
  if (deckParam === "names-of-allah") return "names-of-allah";
  return `${deckParam ?? ""}|${topicSlug}|${kindParam}|${namesSetIndex ?? ""}|${namesMode ?? ""}|${fullTopic ? "all" : ""}`;
}

function buildUrlDeck({
  allWordIds,
  deckParam,
  fullTopic,
  kindParam,
  namesMode,
  namesPace,
  namesSetIndex,
  progress,
  progressReadable,
  topicSlug,
  topics,
  vocab,
}: {
  allWordIds: string[];
  deckParam: string | null;
  fullTopic: boolean;
  kindParam: string;
  namesMode: NamesSessionMode | undefined;
  namesPace: number;
  namesSetIndex: number | undefined;
  progress: ReturnType<typeof useProgress>;
  progressReadable: boolean;
  topicSlug: string;
  topics: Topic[];
  vocab: VocabEntry[];
}): ExerciseDeck | null {
  if (deckParam === "mistakes") {
    const ids = new Set(getMistakeWords(progress, allWordIds));
    const subset = vocab.filter((v) => ids.has(v.id));
    if (subset.length === 0) return null;
    return makeMultipleChoiceDeck(subset, vocab, "ar-to-en", {
      id: "deck-mistakes",
      title: "Review mistakes",
    });
  }
  if (deckParam === "weak") {
    const ids = new Set(getWeakWordIds(progress, vocab));
    const subset = vocab.filter((v) => ids.has(v.id));
    if (subset.length === 0) return null;
    return makeMultipleChoiceDeck(subset, vocab, "ar-to-en", {
      id: "deck-weak",
      title: "Fix weak words",
    });
  }
  if (deckParam === "due") {
    const byId = new Map(vocab.map((v) => [v.id, v]));
    const subset = getDueStudyWordIds(progress, vocab)
      .map((id) => byId.get(id))
      .filter((v): v is VocabEntry => Boolean(v))
      .slice(0, 20);
    if (subset.length === 0) return null;
    return makeMultipleChoiceDeck(subset, vocab, "ar-to-en", {
      id: "deck-due",
      title: "Review due cards",
    });
  }
  if (deckParam === "new") {
    const ids = new Set(getNewWordIds(progress, vocab).slice(0, 10));
    const subset = vocab.filter((v) => ids.has(v.id));
    if (subset.length === 0) return null;
    return makeFlashcardDeck(subset, {
      id: "deck-new",
      title: "Add new words",
    });
  }
  if (deckParam === "names-of-allah") {
    // The Names deck depends on which names were started. Until stored
    // progress is readable (hydration) progress looks empty, and the snapshot
    // below would lock a returning learner into set 1.
    if (!progressReadable) return null;
    return buildNamesOfAllahSessionDeck(progress, {
      mode: namesMode,
      setIndex: namesSetIndex,
      pace: namesPace,
    });
  }
  if (topicSlug) {
    const deck = buildTopicDeck(topicSlug, kindParam, topics, vocab);
    if (!deck || fullTopic) return deck;
    // Which cards a short session holds depends on what was already practised.
    return progressReadable ? shortSession(deck, progress) : null;
  }
  return null;
}

function PracticeInner({ vocab, topics, lessons, rules }: Props) {
  const search = useSearchParams();
  const deckParam = search.get("deck"); // "due" | "weak" | "mistakes" | "new"
  const topicSlug = search.get("topic") ?? "";
  const rawKindParam = search.get("kind");
  const kindParam = search.get("kind") ?? "mc"; // "flashcard" | "mc" | "fill" | "gender" | "ordering"
  const namesSetIndex = deckParam === "names-of-allah" ? parseNamesSetParam(search.get("set")) : undefined;
  const namesMode =
    deckParam === "names-of-allah" ? parseNamesSessionMode(search.get("mode")) : undefined;
  const fullTopic = search.get("all") === "1"; // "Practise all" instead of a short session
  const urlDeckKey = urlDeckKeyOf(deckParam, topicSlug, kindParam, namesSetIndex, namesMode, fullTopic);
  const hasUrlParams = Boolean(deckParam || topicSlug || rawKindParam);
  const namesUrlStale = isStaleNamesPracticeUrl(search);

  return (
    <PracticeSession
      key={urlDeckKey}
      vocab={vocab}
      topics={topics}
      lessons={lessons}
      rules={rules}
      deckParam={deckParam}
      topicSlug={topicSlug}
      kindParam={kindParam}
      fullTopic={fullTopic}
      namesMode={namesMode}
      namesSetIndex={namesSetIndex}
      namesUrlStale={namesUrlStale}
      hasUrlParams={hasUrlParams}
    />
  );
}

function PracticeSession({
  vocab,
  topics,
  lessons,
  rules,
  deckParam,
  topicSlug,
  kindParam,
  fullTopic,
  namesMode,
  namesSetIndex,
  namesUrlStale,
  hasUrlParams,
}: Props & {
  deckParam: string | null;
  topicSlug: string;
  kindParam: string;
  fullTopic: boolean;
  namesMode: NamesSessionMode | undefined;
  namesSetIndex: number | undefined;
  namesUrlStale: boolean;
  hasUrlParams: boolean;
}) {
  const router = useRouter();

  const progress = useProgress();
  const progressReadable = useProgressReadable();
  const namesPace = useNamesPace();
  const allWordIds = useMemo(() => vocab.map((v) => v.id), [vocab]);
  const masteryWordIds = useMemo(() => vocab.filter((v) => !v.isExtra).map((v) => v.id), [vocab]);
  const levelTwoDecks = useMemo(
    () => topics.filter((topic) => topic.slug.startsWith("level-2-")).sort((a, b) => a.order - b.order),
    [topics],
  );
  const urlDeckKey = urlDeckKeyOf(deckParam, topicSlug, kindParam, namesSetIndex, namesMode, fullTopic);

  // Bumped to restart the runner on a new deck from its own end screen.
  const [runKey, setRunKey] = useState(0);
  // Manually selected deck (from button clicks) takes precedence over the URL deck.
  const [manualDeck, setManualDeck] = useState<ExerciseDeck | null>(null);
  const [urlDeckSnapshot, setUrlDeckSnapshot] = useState<{
    key: string;
    deck: ExerciseDeck | null;
  }>(() => ({
    key: urlDeckKey,
    deck: hasUrlParams
      ? buildUrlDeck({
          allWordIds,
          deckParam,
          fullTopic,
          kindParam,
          namesMode,
          namesPace,
          namesSetIndex,
          progress,
          progressReadable,
          topicSlug,
          topics,
          vocab,
        })
      : null,
  }));

  const nextUrlDeck = useMemo(() => {
    if (!hasUrlParams) return null;
    return buildUrlDeck({
      allWordIds,
      deckParam,
      fullTopic,
      kindParam,
      namesMode,
      namesPace,
      namesSetIndex,
      progress,
      progressReadable,
      topicSlug,
      topics,
      vocab,
    });
  }, [
    allWordIds,
    deckParam,
    fullTopic,
    hasUrlParams,
    kindParam,
    namesMode,
    namesPace,
    namesSetIndex,
    progress,
    progressReadable,
    topicSlug,
    topics,
    vocab,
  ]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUrlDeckSnapshot((current) => {
      if (!hasUrlParams) {
        if (current.key === urlDeckKey && current.deck === null) return current;
        return { key: urlDeckKey, deck: null };
      }
      if (current.key === urlDeckKey && current.deck !== null) return current;
      if (current.key === urlDeckKey && nextUrlDeck === null) return current;
      return { key: urlDeckKey, deck: nextUrlDeck };
    });
  }, [hasUrlParams, nextUrlDeck, urlDeckKey]);

  const activeDeck = manualDeck ?? urlDeckSnapshot.deck;

  // Once a Names session is running (built from the URL, or restarted in
  // place from its end screen), drop the one-shot ?mode / ?set so a reload,
  // back or restored tab can't start another move/more batch. The plain
  // Names href is Continue, which is idempotent.
  const namesSessionRunning = activeDeck !== null;
  useEffect(() => {
    if (namesUrlStale && namesSessionRunning) router.replace(namesSessionHref());
  }, [namesUrlStale, namesSessionRunning, router]);

  function exitActive() {
    setManualDeck(null);
    setUrlDeckSnapshot((current) =>
      current.deck ? { ...current, deck: null } : current,
    );
    // If we exited a deck that came from URL params, clear them so a refresh
    // doesn't drop the user back into the deck and the address bar reflects
    // the picker view they're now looking at.
    if (hasUrlParams) {
      router.replace("/practice");
    }
  }

  function startNamesSession(mode: NamesSessionMode) {
    const deck = buildNamesOfAllahSessionDeck(progress, { mode, pace: namesPace });
    if (!deck) {
      router.push("/vocabulary/names-of-allah");
      return;
    }
    setManualDeck(deck);
    setRunKey((key) => key + 1);
  }

  // The whole deck behind a short topic session, for "Next 12" and "Practise all".
  const topicDeck = useMemo(
    () => (topicSlug && !deckParam ? buildTopicDeck(topicSlug, kindParam, topics, vocab) : null),
    [deckParam, kindParam, topicSlug, topics, vocab],
  );
  const inTopicSession = topicDeck !== null && activeDeck?.topicSlug === topicSlug;

  /** End screen of a topic session: the topic's next cards, while any are waiting. */
  function nextTopicSession() {
    if (!inTopicSession || fullTopic) return null;
    const waiting = Math.min(countWaiting(topicDeck, progress), SESSION_CARD_LIMIT);
    if (waiting === 0) return null;
    return {
      label: waiting === 1 ? "Next card" : `Next ${waiting} cards`,
      onStart: () => {
        const next = shortSession(topicDeck, progress);
        setManualDeck({ ...next, questions: next.questions.slice(0, waiting) });
        setRunKey((key) => key + 1);
      },
    };
  }

  /** End screen: go straight into the words just missed, or a few new ones. */
  function nextStepAfter(missedWordIds: string[]) {
    const topicStep = missedWordIds.length === 0 ? nextTopicSession() : null;
    if (topicStep) return topicStep;
    const plan = planNextStep(missedWordIds, getNewWordIds(progress, vocab));
    if (!plan) return null;
    const ids = new Set(plan.wordIds);
    const words = vocab.filter((v) => ids.has(v.id));
    if (words.length === 0) return null;
    const ready = countReadyTomorrow(progress, masteryWordIds);
    return {
      label: nextStepLabel(plan),
      detail:
        ready > 0
          ? `Come back tomorrow: ${ready} ${ready === 1 ? "word" : "words"} will be ready to review.`
          : undefined,
      onStart: () => {
        setManualDeck(
          plan.kind === "missed"
            ? makeMultipleChoiceDeck(words, vocab, "ar-to-en", {
                id: "deck-missed",
                title: "Words you missed",
                // Keeps "Next 12" on offer once the misses are repaired.
                topicSlug: activeDeck?.topicSlug,
              })
            : makeFlashcardDeck(words, { id: "deck-new", title: "Add new words" }),
        );
        setRunKey((key) => key + 1);
      },
    };
  }

  if (activeDeck) {
    return (
      <ExerciseRunner
        key={runKey}
        deck={activeDeck}
        masteryWordIds={masteryWordIds}
        completionExtra={
          activeDeck.topicSlug === NAMES_OF_ALLAH_TOPIC_SLUG ? (
            <NamesOfAllahSessionEnd onStart={startNamesSession} />
          ) : activeDeck.id === "deck-due" || activeDeck.id === "deck-todays-session" ? (
            <NamesOfAllahNudge />
          ) : inTopicSession && !fullTopic && topicDeck.questions.length > SESSION_CARD_LIMIT ? (
            <p className="mt-6 text-sm">
              <Link
                href={practiseAllHref(topicSlug, kindParam)}
                className="rounded font-semibold text-primary underline underline-offset-2 focus-ring"
              >
                Practise all {topicDeck.questions.length} cards in one go
              </Link>
            </p>
          ) : undefined
        }
        nextStep={activeDeck.topicSlug === NAMES_OF_ALLAH_TOPIC_SLUG ? undefined : nextStepAfter}
        onExit={exitActive}
        onAttempt={(_wordId, correct, question) => {
          const dueReview = activeDeck.id === "deck-due";
          for (const a of attemptsToRecord(question, correct, { dueReview })) {
            progressActions.recordAttempt(a.wordId, a.correct, a.opts);
          }
        }}
      />
    );
  }

  const mistakeIds = getMistakeWords(progress, allWordIds);
  const dueIds = getDueStudyWordIds(progress, vocab);
  const namesPlan = getNamesPlan(progress, { pace: namesPace });
  const namesDescription = namesPlanSummary(namesPlan, {
    started: hasStartedNames(progress),
    pace: namesPace,
  });
  const newIds = getNewWordIds(progress, vocab);

  function startTodaysSession() {
    const picked: VocabEntry[] = [];
    const seen = new Set<string>();
    const add = (ids: string[], limit: number) => {
      const wanted = new Set(ids);
      for (const v of vocab) {
        if (picked.length >= 12) return;
        if (limit <= 0) return;
        if (!wanted.has(v.id) || seen.has(v.id)) continue;
        picked.push(v);
        seen.add(v.id);
        limit--;
      }
    };
    add(dueIds, 8);
    add(mistakeIds, 4);
    add(newIds, 12 - picked.length);
    if (picked.length < 12) {
      for (const v of sampleRandom(vocab, 12, Date.now())) {
        if (picked.length >= 12) break;
        if (seen.has(v.id)) continue;
        picked.push(v);
        seen.add(v.id);
      }
    }
    setManualDeck(
      makeMultipleChoiceDeck(picked, vocab, "ar-to-en", {
        id: "deck-todays-session",
        title: "Today's session",
      }),
    );
  }

  const sessionParts = [
    dueIds.length > 0 ? `${dueIds.length} due` : null,
    mistakeIds.length > 0 ? `${mistakeIds.length} to fix` : null,
    newIds.length > 0 ? `new words` : null,
  ].filter(Boolean);

  return (
    <div className="space-y-10">
      <header>
        <p className="section-label">Daily training</p>
        <h1 className="mt-1 page-title">Practice</h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Pick a deck and play. Every answered card counts toward your daily goal and your
          per-word mastery.
        </p>
      </header>

      <section className="brand-panel brand-panel-dots relative overflow-hidden rounded-[18px] p-5 sm:p-8 shadow-[var(--shadow-md),inset_0_1px_0_oklch(1_0_0/8%)]">
        <div className="flex flex-wrap items-center justify-between gap-6">
          <div className="min-w-0">
            <h2 className="section-title">Today&apos;s session</h2>
            <p className="mt-1 text-sm text-foreground-soft">
              {sessionParts.length > 0
                ? `A 12-card mix picked for you: ${sessionParts.join(" · ")}.`
                : "A 12-card mix picked from across your lessons."}
            </p>
          </div>
          <button
            type="button"
            onClick={startTodaysSession}
            className="btn-chunky btn-chunky-primary flex shrink-0 items-center gap-2 rounded-[14px] bg-primary px-7 py-3.5 text-base font-bold text-primary-foreground focus-ring"
          >
            <Play className="h-5 w-5" aria-hidden />
            Start today&apos;s session
          </button>
        </div>
      </section>

      <NewWordSourcePicker decks={levelTwoDecks} />

      <section>
        <h2 className="text-lg font-display">Quick decks</h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {dueIds.length > 0 ? (
            <DeckCard
              title="Review due cards"
              description="Words scheduled for review today."
              icon={CalendarClock}
              hue="primary"
              badge={`${dueIds.length} due`}
              onClick={() => {
                const byId = new Map(vocab.map((v) => [v.id, v]));
                const subset = dueIds
                  .map((id) => byId.get(id))
                  .filter((v): v is VocabEntry => Boolean(v))
                  .slice(0, 20);
                setManualDeck(
                  makeMultipleChoiceDeck(subset, vocab, "ar-to-en", {
                    id: "deck-due",
                    title: "Review due cards",
                  }),
                );
              }}
            />
          ) : null}
          {newIds.length > 0 ? (
            <DeckCard
              title="Add new words"
              description={`Preview 10 unseen words as flashcards, from ${newWordSourceLabel(progress.newWordSource, levelTwoDecks)}.`}
              icon={Sparkles}
              hue="gold"
              badge={`${Math.min(newIds.length, 10)} new`}
              onClick={() => {
                const ids = new Set(newIds.slice(0, 10));
                const subset = vocab.filter((v) => ids.has(v.id));
                setManualDeck(
                  makeFlashcardDeck(subset, {
                    id: "deck-new",
                    title: "Add new words",
                  }),
                );
              }}
            />
          ) : null}
          <DeckCard
            title="Mixed multiple choice"
            description="Random 12 words across all lessons (Arabic ↔ English)."
            icon={Shuffle}
            hue="present"
            onClick={() => {
              const sample = sampleRandom(vocab, 12, Date.now());
              setManualDeck(
                makeMultipleChoiceDeck(sample, vocab, "ar-to-en", {
                  id: "deck-mixed-mc",
                  title: "Mixed multiple choice",
                }),
              );
            }}
          />
          <DeckCard
            title="Flashcards (mixed)"
            description="Tap to flip. Self-rate after each card."
            icon={Layers}
            hue="past"
            onClick={() => {
              const sample = sampleRandom(vocab, 15, Date.now());
              setManualDeck(
                makeFlashcardDeck(sample, {
                  id: "deck-mixed-flash",
                  title: "Mixed flashcards",
                }),
              );
            }}
          />
          <DeckCard
            title="Names of Allah"
            description={namesDescription}
            icon={Star}
            hue="gold"
            onClick={() =>
              startNamesSession(namesPlan.primary.kind === "keep" ? "keep" : "continue")
            }
          />
          <DeckCard
            title="Type the transliteration"
            description="Read the Arabic, type the pronunciation."
            icon={Keyboard}
            hue="command"
            onClick={() => {
              const sample = sampleRandom(vocab, 10, Date.now());
              setManualDeck(
                makeFillBlankDeck(sample, {
                  id: "deck-mixed-fill",
                  title: "Type the transliteration",
                }),
              );
            }}
          />
          <DeckCard
            title="Gender quiz"
            description="Decide masculine or feminine on Body Parts and Entities."
            icon={VenusAndMars}
            hue="masdar"
            onClick={() => {
              const candidates = vocab.filter((v) => v.gender === "M" || v.gender === "F");
              const sample = sampleRandom(candidates, 12, Date.now());
              setManualDeck(
                makeGenderQuizDeck(sample, {
                  id: "deck-mixed-gender",
                  title: "Gender quiz",
                }),
              );
            }}
          />
          {mistakeIds.length > 0 ? (
            <DeckCard
              title="Review mistakes"
              description="Words you've recently gotten wrong."
              icon={AlertTriangle}
              hue="danger"
              badge={`${mistakeIds.length} to fix`}
              onClick={() => {
                const ids = new Set(mistakeIds);
                const subset = vocab.filter((v) => ids.has(v.id));
                setManualDeck(
                  makeMultipleChoiceDeck(subset, vocab, "ar-to-en", {
                    id: "deck-mistakes",
                    title: "Review mistakes",
                  }),
                );
              }}
            />
          ) : null}
        </div>
      </section>

      <section>
        <h2 className="text-lg font-display">Foundations drills</h2>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Bite-size warm-ups that drill specific skills. Built for this site —
          not from the lessons.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Link
            href="/practice/verb-families"
            className="btn-chunky group flex items-start gap-4 rounded-[14px] border-2 border-hairline bg-card p-4 text-left hover:bg-background-soft focus-ring"
          >
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-tense-command text-tense-command-accent">
              <Shuffle className="h-5 w-5" aria-hidden />
            </span>
            <span className="min-w-0 flex-1">
              <span className="text-sm font-semibold">Verb families</span>
              <span className="mt-0.5 block text-xs text-muted-foreground">
                Explore four connected forms, then sort them into the right columns.
              </span>
            </span>
          </Link>
          <DeckCard
            title="Match pairs"
            description="Tap one Arabic, then its English match. Five rounds of six."
            icon={Puzzle}
            hue="present"
            onClick={() => {
              const sample = sampleRandom(vocab, 30, Date.now());
              setManualDeck(
                makeMatchPairsDeck(sample, {
                  id: "deck-match-pairs",
                  title: "Match pairs",
                }),
              );
            }}
          />
          <DeckCard
            title="Which letter?"
            description="Spot the Arabic letter and pick its name. 12 cards across all positions."
            icon={Search}
            hue="past"
            onClick={() => {
              setManualDeck(
                makeWhichLetterDeck({
                  id: "deck-which-letter",
                  title: "Which letter?",
                  positions: "all",
                }),
              );
            }}
          />
          <DeckCard
            title="Connecting letters"
            description="Read disconnected letters; pick the connected word they spell."
            icon={Link2}
            hue="command"
            onClick={() => {
              setManualDeck(
                makeConnectingLettersDeck(vocab, {
                  id: "deck-connecting-letters",
                  title: "Connecting letters",
                }),
              );
            }}
          />
          <DeckCard
            title="Fill the blank"
            description="Pick the missing word in a short Arabic phrase from the lessons."
            icon={PenLine}
            hue="masdar"
            onClick={() => {
              setManualDeck(
                makeClozeDeck(rules, vocab, {
                  id: "deck-cloze",
                  title: "Fill the blank",
                }),
              );
            }}
          />
        </div>
      </section>

      {levelTwoDecks.length > 0 ? (
        <section aria-labelledby="level-two-decks-heading">
          <h2 id="level-two-decks-heading" className="text-lg font-display">
            Level 2 decks
          </h2>
          <p className="text-xs text-muted-foreground">
            One deck per Level 2 topic, up to 12 cards at a time. A verb is one card with its past, present, command and
            verbal noun; quizzes ask about one form at a time.
          </p>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {levelTwoDecks.map((deck) => {
              const subset = topicVocab(vocab, deck, deck.slug);
              if (subset.length === 0) return null;
              const fraction = topicProgressFraction(
                progress,
                subset.map((v) => v.id),
              );
              return (
                <div
                  key={deck.slug}
                  className="flex items-center gap-4 rounded-[14px] border-2 border-hairline bg-card p-4"
                >
                  <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] bg-tense-command text-tense-command-accent">
                    <Layers className="h-5 w-5" aria-hidden />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">
                      {deck.name.replace(/^Level 2 · /, "")}
                    </p>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-1.5 w-full max-w-40 overflow-hidden rounded-full bg-muted">
                        <div
                          className="h-full rounded-full bg-tense-command-accent"
                          style={{ width: `${Math.round(fraction * 100)}%` }}
                        />
                      </div>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {subset.length} cards
                      </span>
                    </div>
                    <div className="mt-2 flex gap-3 text-sm font-bold text-primary">
                      <Link href={`/practice?topic=${deck.slug}&kind=flashcard`} className="rounded focus-ring hover:underline">
                        Flashcards →
                      </Link>
                      <Link href={`/practice?topic=${deck.slug}&kind=mc`} className="rounded focus-ring hover:underline">
                        Quiz →
                      </Link>
                      {subset.length > SESSION_CARD_LIMIT ? (
                        <Link href={practiseAllHref(deck.slug, "flashcard")} className="rounded focus-ring hover:underline">
                          All {subset.length} →
                        </Link>
                      ) : null}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      ) : null}

      <section>
        <h2 className="text-lg font-display">Level 1 lessons</h2>
        <p className="text-xs text-muted-foreground">
          One lesson at a time, up to 12 cards per session: due and new words first.
        </p>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {lessons.map((l) => {
            const subset = vocab.filter((v) => v.lessonId === l.id);
            if (subset.length === 0) return null;
            const identity = getLessonIdentity(l.topicSlugs[0] ?? "");
            const LessonIcon = identity.icon;
            const fraction = topicProgressFraction(
              progress,
              subset.map((v) => v.id),
            );
            return (
              <Link
                key={l.id}
                href={`/practice?topic=${l.topicSlugs[0]}&kind=mc`}
                className="btn-chunky flex items-center gap-4 rounded-[14px] border-2 border-hairline bg-card p-4 hover:bg-background-soft focus-ring"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] ${identity.chip}`}
                >
                  <LessonIcon className="h-5 w-5" aria-hidden />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">
                    <span className="text-muted-foreground">{l.number}.</span> {l.title}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2">
                    <div className="h-1.5 w-full max-w-40 overflow-hidden rounded-full bg-muted">
                      <div
                        className={`h-full rounded-full ${identity.bar}`}
                        style={{ width: `${Math.round(fraction * 100)}%` }}
                      />
                    </div>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {subset.length} words
                    </span>
                  </div>
                </div>
                <span className="shrink-0 text-sm font-bold text-primary">Start →</span>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function practiseAllHref(topicSlug: string, kind: string): string {
  return `/practice?topic=${topicSlug}&kind=${kind}&all=1`;
}

/** Every card of a topic, before it is cut down to one session. */
function buildTopicDeck(
  topicSlug: string,
  kind: string,
  topics: Topic[],
  vocab: VocabEntry[],
): ExerciseDeck | null {
  const topic = topics.find((t) => t.slug === topicSlug);
  const subset = topicVocab(vocab, topic, topicSlug);
  if (subset.length === 0 || !topic) return null;
  return buildDeck(kind, subset, vocab, topicSlug, `${topic.name} · ${kindLabel(kind)}`);
}

/** A topic's words, in the topic's own study order when it has one. */
function topicVocab(vocab: VocabEntry[], topic: Topic | undefined, slug: string): VocabEntry[] {
  if (!topic?.wordIds) return vocab.filter((v) => v.topicSlugs.includes(slug));
  const byId = new Map(vocab.map((v) => [v.id, v]));
  return topic.wordIds.map((id) => byId.get(id)).filter((v): v is VocabEntry => Boolean(v));
}

function newWordSourceLabel(source: string | undefined, decks: Topic[]): string {
  if (!source || source === DEFAULT_NEW_WORD_SOURCE) return "every lesson in course order";
  if (source === "level-1") return "Level 1";
  if (source === "level-2") return "Level 2";
  return decks.find((deck) => deck.slug === source)?.name ?? "every lesson in course order";
}

/** Where "Add new words" (here and on the home page) takes unseen words from. */
function NewWordSourcePicker({ decks }: { decks: Topic[] }) {
  const progress = useProgress();
  const value = progress.newWordSource ?? DEFAULT_NEW_WORD_SOURCE;
  return (
    <section className="surface flex flex-wrap items-center justify-between gap-3 px-4 py-3">
      <div className="min-w-0">
        <label htmlFor="new-word-source" className="text-sm font-semibold">
          New words come from
        </label>
        <p className="text-xs text-muted-foreground">
          Reviews always include every word you have started, from any level.
        </p>
      </div>
      <select
        id="new-word-source"
        value={value}
        onChange={(event) => progressActions.setNewWordSource(event.target.value)}
        className="h-10 max-w-full rounded-[10px] border-2 border-hairline bg-background-soft px-3 text-sm font-medium focus-ring"
      >
        <option value={DEFAULT_NEW_WORD_SOURCE}>All lessons, in course order</option>
        <option value="level-1">Level 1</option>
        <option value="level-2">Level 2</option>
        {decks.map((deck) => (
          <option key={deck.slug} value={deck.slug}>
            {deck.name}
          </option>
        ))}
      </select>
    </section>
  );
}

type DeckHue = "primary" | "gold" | "danger" | "past" | "present" | "command" | "masdar";

const HUE_STYLES: Record<DeckHue, { chip: string; bar: string }> = {
  primary: { chip: "bg-primary/10 text-primary", bar: "bg-primary" },
  gold: { chip: "bg-accent-gold-soft text-accent-gold", bar: "bg-accent-gold" },
  danger: { chip: "bg-danger-soft text-danger", bar: "bg-danger" },
  past: { chip: "bg-tense-past text-tense-past-accent", bar: "bg-tense-past-accent" },
  present: {
    chip: "bg-tense-present text-tense-present-accent",
    bar: "bg-tense-present-accent",
  },
  command: {
    chip: "bg-tense-command text-tense-command-accent",
    bar: "bg-tense-command-accent",
  },
  masdar: {
    chip: "bg-tense-masdar text-tense-masdar-accent",
    bar: "bg-tense-masdar-accent",
  },
};


function DeckCard({
  title,
  description,
  icon: Icon,
  hue,
  badge,
  onClick,
}: {
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  hue: DeckHue;
  badge?: string;
  onClick: () => void;
}) {
  const styles = HUE_STYLES[hue];
  return (
    <button
      type="button"
      onClick={onClick}
      className="btn-chunky group flex items-start gap-4 rounded-[14px] border-2 border-hairline bg-card p-4 text-left hover:bg-background-soft focus-ring"
    >
      <span
        className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] ${styles.chip}`}
      >
        <Icon className="h-5 w-5" aria-hidden />
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{title}</span>
          {badge ? (
            <span
              className={`chip px-2 py-0.5 text-[11px] font-bold ${styles.chip}`}
            >
              {badge}
            </span>
          ) : null}
        </span>
        <span className="mt-0.5 block text-xs text-muted-foreground">{description}</span>
      </span>
    </button>
  );
}

function sampleRandom<T>(arr: T[], n: number, seed: number): T[] {
  const a = [...arr];
  // Reduce the seed into the LCG's range first. Date.now() (~1.78e12 in 2026)
  // multiplied by 9301 overflows Number.MAX_SAFE_INTEGER (9.0e15) on the
  // first step, costing precision on the first swap.
  let s = (seed % 233280) || 1;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, Math.min(n, a.length));
}

function kindLabel(kind: string): string {
  switch (kind) {
    case "flashcard":
      return "Flashcards";
    case "fill":
      return "Type-the-translit";
    case "gender":
      return "Gender quiz";
    case "ordering":
      return "Ordering";
    default:
      return "Multiple choice";
  }
}

function buildDeck(
  kind: string,
  subset: VocabEntry[],
  pool: VocabEntry[],
  topicSlug: string,
  title: string,
): ExerciseDeck {
  const id = `deck-${topicSlug}-${kind}`;
  switch (kind) {
    case "flashcard":
      return makeFlashcardDeck(subset, { id, title, topicSlug });
    case "fill":
      return makeFillBlankDeck(subset, { id, title, topicSlug });
    case "gender":
      return makeGenderQuizDeck(subset, { id, title, topicSlug });
    case "ordering": {
      const orderBy: "numericValue" | "weekdayIndex" | "monthIndex" =
        topicSlug === "numbers"
          ? "numericValue"
          : topicSlug === "days-of-the-week"
            ? "weekdayIndex"
            : "monthIndex";
      return makeOrderingDeck(subset, { id, title, topicSlug, orderBy });
    }
    default:
      return makeMultipleChoiceDeck(subset, pool, "ar-to-en", { id, title, topicSlug });
  }
}
