"use client";

import {
  createContext,
  useContext,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { ArrowLeft, Check, Flame, Loader2, RotateCcw, Trophy, Volume2, X } from "lucide-react";

import { ArabicText } from "@/components/arabic-text";
import { AutoplayToggle } from "@/components/autoplay-toggle";
import { Prose } from "@/components/prose";
import { SpeakerButton } from "@/components/speaker-button";
import { TranslitReveal } from "@/components/translit-reveal";
import { trackEvent } from "@/lib/analytics";
import { createExitTracker, type ExitTracker } from "@/lib/session-exit";
import { cn } from "@/lib/cn";
import { useChoiceKeys } from "@/lib/choice-keys";
import {
  prefetchWordAudio,
  releasePrefetchedAudio,
} from "@/lib/audio-prefetch";
import { getAudioForWord } from "@/lib/audio";
import { autoplayWord, stopAutoplay, useAutoplayPreference } from "@/lib/autoplay";
import { getSiteContent } from "@/lib/content";
import { playWordUrl, stopWord, unlockWordPlayer, useWordPlayerStatus } from "@/lib/word-player";
import { summarizeMastery, useProgress } from "@/lib/progress";
import { clearSession, saveSession, type SessionState } from "@/lib/saved-session";
import {
  answerFeedback,
  comboFeedback,
  completeFeedback,
  haptic,
  playSound,
  unlockAudio,
} from "@/lib/feedback";
import {
  checkFillBlankAnswer,
  checkMatchPairsAnswer,
  checkOrderingAnswer,
  attemptsToRecord,
  gradedQuestionCount,
  isRequeuedCopy,
  requeueMissed,
  speakerLabelFor,
} from "@/lib/exercises";
import {
  arabicDisplaySize,
  arabicOptionSize,
  englishDisplaySize,
  flashcardSceneSize,
} from "@/lib/text-layout";
import type { ExerciseDeck, ExerciseOption, ExerciseQuestion, MatchPair } from "@/lib/types";

interface Props {
  deck: ExerciseDeck;
  /** Where to keep the session so a reload can carry on; see saved-session.ts. */
  slot: string;
  /** Carry on from here instead of the first card (read once, on mount). */
  resume?: SessionState;
  onExit: () => void;
  onAttempt: (
    wordId: string | undefined,
    correct: boolean,
    question: ExerciseQuestion,
  ) => void;
  /** Every word that counts toward "words mastered" (Level 1 and Level 2 cards). */
  masteryWordIds?: string[];
  /** Extra content on the completion screen, under the stats. */
  completionExtra?: ReactNode;
  /** The end screen's main button, given the words missed this session. */
  nextStep?: (missedWordIds: string[]) => SessionNextStep | null;
}

export interface SessionNextStep {
  label: string;
  /** What happens next, e.g. how many words are ready tomorrow. */
  detail?: string;
  onStart: () => void;
}

const MasteryWordIdsContext = createContext<string[] | undefined>(undefined);

export function ExerciseRunner({ masteryWordIds, ...props }: Props) {
  return (
    <MasteryWordIdsContext.Provider value={masteryWordIds}>
      <ExerciseRunnerInner {...props} />
    </MasteryWordIdsContext.Provider>
  );
}

function ExerciseRunnerInner({
  deck,
  slot,
  resume,
  onExit,
  onAttempt,
  completionExtra,
  nextStep,
}: Omit<Props, "masteryWordIds">) {
  // Immersive mode: on phones the site chrome (topbar, tab bar, footer) is
  // hidden via this body class while a deck is running, so the whole
  // viewport belongs to the session.
  const hasQuestions = deck.questions.length > 0;
  useEffect(() => {
    if (!hasQuestions) return;
    document.body.classList.add("session-active");
    return () => document.body.classList.remove("session-active");
  }, [hasQuestions]);

  // Resume the (mobile-suspended) AudioContext on every tap so answer chimes
  // are never swallowed, and warm the deck's pronunciation recordings so
  // playback is instant instead of waiting on a network fetch.
  useEffect(() => {
    if (!hasQuestions) return;
    const unlock = () => {
      unlockAudio();
      unlockWordPlayer();
    };
    window.addEventListener("pointerdown", unlock, { passive: true });
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      stopAutoplay();
    };
  }, [hasQuestions]);
  useEffect(() => {
    prefetchWordAudio(
      deck.questions.flatMap((q) => [
        q.audioArabic,
        q.promptArabic,
        ...(q.options?.map((o) => o.text) ?? []),
        ...(q.pairs?.flatMap((p) => [p.leftText, p.rightText]) ?? []),
      ]),
    );
    return releasePrefetchedAudio;
  }, [deck]);

  const sessionInfo = useMemo(
    () => ({
      deck_id: deck.id,
      deck_title: deck.title,
      exercise_kind: deck.questions[0]?.kind ?? "none",
      question_count: deck.questions.length,
      topic_slug: deck.topicSlug,
      lesson_id: deck.lessonId,
      ...(deck.setNumber !== undefined ? { set_number: deck.setNumber } : {}),
    }),
    [deck],
  );
  // A session carried on after a reload was already counted as started.
  const [resumedAt] = useState(resume?.index);
  useEffect(() => {
    if (!hasQuestions) return;
    if (resumedAt === undefined) trackEvent("practice_session_started", sessionInfo);
    else trackEvent("practice_session_resumed", { ...sessionInfo, question_index: resumedAt });
  }, [hasQuestions, resumedAt, sessionInfo]);

  const [index, setIndex] = useState(resume?.index ?? 0);
  // The questions being asked: the deck's, plus re-asked copies of misses
  // (decks with `requeueMisses`). Reset whenever the deck changes.
  const [questions, setQuestions] = useState(resume?.questions ?? deck.questions);
  const [questionsDeck, setQuestionsDeck] = useState(deck);
  if (questionsDeck !== deck) {
    setQuestionsDeck(deck);
    setQuestions(deck.questions);
  }
  const [results, setResults] = useState<{ correct: number; wrong: number }>(
    resume?.results ?? { correct: 0, wrong: 0 },
  );
  const [missedWordIds, setMissedWordIds] = useState<string[]>(resume?.missedWordIds ?? []);
  const [combo, setCombo] = useState(resume?.combo ?? 0);
  const [bestCombo, setBestCombo] = useState(resume?.bestCombo ?? 0);
  const [done, setDone] = useState(false);

  // Remember the current card for a reload. Finishing or leaving the session
  // forgets it; a reload runs no cleanup, so there it stays.
  useEffect(() => {
    if (!hasQuestions || done) return clearSession();
    saveSession({ slot, deck, state: { questions, index, results, missedWordIds, combo, bestCombo } });
  }, [bestCombo, combo, deck, done, hasQuestions, index, missedWordIds, questions, results, slot]);
  useEffect(() => () => clearSession(), []);

  // Drop-off analytics: one `practice_session_exited` per unfinished run,
  // whether the learner taps exit, closes the tab or navigates away.
  // Latest position lives in refs so the pagehide/unmount handlers see it.
  const exitStateRef = useRef({ sessionInfo, index, results });
  useEffect(() => {
    exitStateRef.current = { sessionInfo, index, results };
  }, [sessionInfo, index, results]);
  const exitTrackerRef = useRef<ExitTracker | null>(null);
  function exitTracker(): ExitTracker {
    exitTrackerRef.current ??= createExitTracker((reason) => {
      const state = exitStateRef.current;
      trackEvent("practice_session_exited", {
        ...state.sessionInfo,
        question_index: state.index,
        answered: state.results.correct + state.results.wrong,
        correct: state.results.correct,
        wrong: state.results.wrong,
        reason,
      });
    });
    return exitTrackerRef.current;
  }
  useEffect(() => {
    if (!hasQuestions) return;
    const tracker = exitTracker();
    tracker.reset();
    const onPageHide = () => tracker.exit("left_page");
    window.addEventListener("pagehide", onPageHide);
    return () => {
      window.removeEventListener("pagehide", onPageHide);
      tracker.exit("left_page");
    };
    // The tracker is created once per runner; only (re)arm on mount.
  }, [hasQuestions]);

  // A word read out on this question (e.g. on a flashcard flip) must never
  // carry over into the next one.
  useEffect(() => stopAutoplay, [index]);

  const question = questions[index];
  // Re-asked copies are extra practice: the position, progress bar and
  // graded totals count only the original questions (first attempts).
  const originals = questions.filter((q) => !isRequeuedCopy(q));
  const total = originals.length;
  const originalsBefore = questions
    .slice(0, index)
    .filter((q) => !isRequeuedCopy(q)).length;
  // A copy shows the number of the last original asked, not the next one's.
  const position = question && isRequeuedCopy(question)
    ? Math.max(1, Math.min(originalsBefore, total))
    : Math.min(originalsBefore + 1, total);
  // Intro cards are shown but not scored, so accuracy is out of graded cards.
  const gradedTotal = gradedQuestionCount({ ...deck, questions: originals });
  const ratio = total === 0 ? 0 : originalsBefore / total;

  if (deck.questions.length === 0) {
    return (
      <div className="surface p-8 text-center">
        <p className="text-base text-foreground">
          This deck doesn&apos;t have any questions yet.
        </p>
        <button
          type="button"
          onClick={onExit}
          className="btn-chunky btn-chunky-primary mt-3 rounded-[14px] bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground focus-ring"
        >
          Back to practice
        </button>
      </div>
    );
  }

  if (done) {
    return (
      <CompletionScreen
        deckTitle={deck.title}
        total={gradedTotal}
        unit={gradedTotal < total ? "questions" : "cards"}
        correct={results.correct}
        wrong={results.wrong}
        bestCombo={bestCombo}
        extra={completionExtra}
        nextStep={nextStep?.(missedWordIds) ?? null}
        onRunAgain={() => {
          trackEvent("practice_session_started", sessionInfo);
          exitTracker().reset();
          setIndex(0);
          setQuestions(deck.questions);
          setResults({ correct: 0, wrong: 0 });
          setMissedWordIds([]);
          setCombo(0);
          setBestCombo(0);
          setDone(false);
        }}
        onExit={onExit}
      />
    );
  }

  function recordAndAdvance(correct: boolean) {
    onAttempt(question.wordId, correct, question);
    // A re-asked copy is extra practice: it is not scored, and the parent
    // records no progress attempt for it (see attemptsToRecord).
    const scored = !isRequeuedCopy(question);
    if (scored) {
      setResults((r) =>
        correct
          ? { ...r, correct: r.correct + 1 }
          : { ...r, wrong: r.wrong + 1 },
      );
    }
    if (!correct) {
      const missed = attemptsToRecord(question, false, { dueReview: false }).map((a) => a.wordId);
      setMissedWordIds((ids) => [...ids, ...missed]);
    }
    let nextQuestions = questions;
    if (!correct && deck.requeueMisses) {
      nextQuestions = requeueMissed(questions, index);
      if (nextQuestions !== questions) setQuestions(nextQuestions);
    }
    // A correct re-ask keeps the current run going but does not extend it.
    if (!correct) {
      setCombo(0);
    } else if (scored) {
      const next = combo + 1;
      setCombo(next);
      setBestCombo((b) => Math.max(b, next));
      if (next === 3 || (next > 3 && next % 5 === 0)) comboFeedback();
    }
    if (index + 1 >= nextQuestions.length) {
      finish(
        results.correct + (scored && correct ? 1 : 0),
        results.wrong + (scored && !correct ? 1 : 0),
        Math.max(bestCombo, correct && scored ? combo + 1 : 0),
      );
    } else {
      setIndex(index + 1);
    }
  }

  function finish(finalCorrect: number, finalWrong: number, finalBestCombo: number) {
    trackEvent("practice_session_completed", {
      ...sessionInfo,
      correct: finalCorrect,
      wrong: finalWrong,
      accuracy:
        gradedTotal > 0 ? Math.round((finalCorrect / gradedTotal) * 100) : 0,
      best_combo: finalBestCombo,
    });
    exitTracker().complete();
    setDone(true);
  }

  /** Intro cards record no attempt and leave the score and combo alone. */
  function advanceIntro() {
    if (index + 1 >= questions.length) {
      finish(results.correct, results.wrong, bestCombo);
    } else {
      setIndex(index + 1);
    }
  }

  return (
    <div className="flex min-h-[calc(100dvh-4.5rem)] flex-col gap-4 sm:min-h-0">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => {
            exitTracker().exit("exit_button");
            onExit();
          }}
          className="icon-btn"
          aria-label="Exit deck"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <p className="truncate text-sm font-semibold text-foreground">
              {deck.title}
            </p>
            <p className="shrink-0 text-xs tabular-nums text-muted-foreground">
              {position} / {total}
            </p>
          </div>
          <div
            className="mt-1.5 h-3 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={originalsBefore}
            aria-label="Deck progress"
          >
            <div
              className="h-full rounded-full bg-gradient-to-r from-primary to-accent-aqua transition-[width] duration-500 ease-out"
              style={{ width: `${Math.max(ratio * 100, 4)}%` }}
            />
          </div>
        </div>
        {combo >= 3 ? (
          <span
            key={combo}
            className="combo-pop chip flex shrink-0 bg-accent-gold-soft text-foreground"
          >
            <Flame className="h-3.5 w-3.5 text-accent-gold" aria-hidden />
            {combo} in a row!
          </span>
        ) : null}
        <AutoplayToggle className="shrink-0" />
      </div>

      <div
        key={question.id}
        className="question-enter flex flex-1 flex-col justify-center sm:block"
      >
        {question.intro ? (
          <IntroCardView question={question} onNext={advanceIntro} />
        ) : (
          <QuestionView question={question} onAnswer={recordAndAdvance} />
        )}
      </div>
    </div>
  );
}

const CONFETTI_COLORS = [
  "var(--primary)",
  "var(--accent-gold)",
  "var(--accent-amber)",
  "var(--accent-terracotta)",
  "var(--accent-teal)",
];

function ConfettiBurst({ count = 28 }: { count?: number }) {
  return (
    <div
      aria-hidden
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {Array.from({ length: count }, (_, i) => (
        <span
          key={i}
          className="confetti-piece"
          style={{
            left: `${(i * 37 + 13) % 100}%`,
            backgroundColor: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
            animationDelay: `${(i % 7) * 0.12}s`,
            animationDuration: `${2 + (i % 5) * 0.25}s`,
          }}
        />
      ))}
    </div>
  );
}

function CountUpNumber({
  value,
  suffix = "",
  className,
}: {
  value: number;
  suffix?: string;
  className?: string;
}) {
  const [display, setDisplay] = useState(0);
  const raf = useRef<number | null>(null);

  useEffect(() => {
    const duration = 800;
    const start = performance.now();
    function tick(now: number) {
      const t = Math.min((now - start) / duration, 1);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(Math.round(eased * value));
      if (t < 1) raf.current = requestAnimationFrame(tick);
    }
    raf.current = requestAnimationFrame(tick);
    return () => {
      if (raf.current !== null) cancelAnimationFrame(raf.current);
    };
  }, [value]);

  return (
    <span className={cn("tabular-nums", className)}>
      {display}
      {suffix}
    </span>
  );
}

function CompletionScreen({
  deckTitle,
  total,
  unit,
  correct,
  wrong,
  bestCombo,
  extra,
  nextStep,
  onRunAgain,
  onExit,
}: {
  deckTitle: string;
  total: number;
  /** "questions" when the session also had cards that only showed a word. */
  unit: "cards" | "questions";
  correct: number;
  wrong: number;
  bestCombo: number;
  extra?: ReactNode;
  nextStep: SessionNextStep | null;
  onRunAgain: () => void;
  onExit: () => void;
}) {
  const accuracy = total > 0 ? Math.round((correct / total) * 100) : 0;
  const perfect = accuracy === 100;

  useEffect(() => {
    completeFeedback();
  }, []);

  const heading = perfect
    ? "Perfect session!"
    : accuracy >= 80
      ? "Great work!"
      : "Session complete";

  return (
    <div className="relative overflow-hidden surface p-8 text-center">
      {accuracy >= 80 ? <ConfettiBurst count={perfect ? 36 : 24} /> : null}
      <div
        className={cn(
          "trophy-pop mx-auto flex h-16 w-16 items-center justify-center rounded-full",
          perfect ? "bg-accent-gold-soft" : "bg-primary/10",
        )}
      >
        <Trophy
          className={cn(
            "h-8 w-8",
            perfect ? "text-accent-gold" : "text-primary",
          )}
          aria-hidden
        />
      </div>
      <h2 className="mt-4 section-title">{heading}</h2>
      <p className="mt-1 text-sm text-muted-foreground">
        {deckTitle} · {total} {unit}
      </p>
      <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-6">
        <div className="min-w-0 rounded-[10px] border border-primary/30 bg-primary/5 px-2 py-3 text-center sm:px-4">
          <p className="text-2xl sm:text-3xl font-bold text-primary">
            <CountUpNumber value={accuracy} suffix="%" />
          </p>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Accuracy
          </p>
        </div>
        <div className="min-w-0 rounded-[10px] border border-success/40 bg-success-soft px-2 py-3 text-center sm:px-4">
          <p className="text-2xl sm:text-3xl font-bold text-success">
            <CountUpNumber value={correct} />
          </p>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Correct
          </p>
        </div>
        <div className="min-w-0 rounded-[10px] border border-danger/40 bg-danger-soft px-2 py-3 text-center sm:px-4">
          <p className="text-2xl sm:text-3xl font-bold text-danger">
            <CountUpNumber value={wrong} />
          </p>
          <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Missed
          </p>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {bestCombo >= 3 ? (
          <p className="chip">
            <Flame className="h-3.5 w-3.5 text-accent-gold" aria-hidden />
            Best streak: {bestCombo} in a row
          </p>
        ) : null}
        <MasteryChip />
      </div>
      {extra}
      {nextStep ? (
        <div className="mt-6">
          <button
            type="button"
            onClick={nextStep.onStart}
            className="btn-chunky btn-chunky-primary w-full rounded-[14px] bg-primary px-5 py-3 text-base font-bold text-primary-foreground focus-ring sm:w-auto"
          >
            {nextStep.label}
          </button>
          {nextStep.detail ? (
            <p className="mt-3 text-sm text-muted-foreground">{nextStep.detail}</p>
          ) : null}
        </div>
      ) : null}
      <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
        <button
          type="button"
          onClick={onRunAgain}
          className="btn-chunky rounded-[14px] border border-hairline bg-background-soft px-5 py-2.5 text-sm font-semibold hover:bg-muted focus-ring"
        >
          <RotateCcw className="mr-1 inline h-3.5 w-3.5" />
          Run again
        </button>
        <button
          type="button"
          onClick={onExit}
          className={cn(
            "btn-chunky rounded-[14px] px-5 py-2.5 text-sm font-semibold focus-ring",
            nextStep
              ? "border border-hairline bg-background-soft hover:bg-muted"
              : "btn-chunky-primary bg-primary text-primary-foreground",
          )}
        >
          Back to practice
        </button>
      </div>
    </div>
  );
}

/** Words mastered across the vocabulary bank, derived from existing progress.
 *  Before the first one is mastered it counts words started instead, so a
 *  good first session never ends on "0 mastered". */
function MasteryChip() {
  const progress = useProgress();
  const provided = useContext(MasteryWordIdsContext);
  const allWordIds = useMemo(
    () => provided ?? getSiteContent().vocab.filter((v) => !v.isExtra).map((v) => v.id),
    [provided],
  );
  const summary = summarizeMastery(progress, allWordIds);
  if (summary.mastered === 0) {
    if (summary.started === 0) return null;
    return (
      <p className="chip tabular-nums">
        {summary.started} {summary.started === 1 ? "word" : "words"} started
      </p>
    );
  }
  return (
    <p
      className="chip tabular-nums"
      title="Mastered means answered correctly often enough to reach the top mastery rating."
    >
      {summary.mastered} / {summary.total} words mastered
    </p>
  );
}

const ANSWER_WORD_DELAY_MS = 250;

/**
 * False for a moment after a card appears. Its buttons sit where the last
 * card's were, so the second half of a double tap would answer it unseen.
 */
function useCardSettled(): () => boolean {
  const shownAt = useRef(0);
  useEffect(() => {
    shownAt.current = Date.now();
  }, []);
  return () => Date.now() - shownAt.current > 350;
}

/** Tick or cross on an answered choice, so colour isn't the only sign. */
function AnswerMark({ answered, correct, chosen }: { answered: boolean; correct: boolean; chosen: boolean }) {
  if (!answered || (!correct && !chosen)) return null;
  const Icon = correct ? Check : X;
  return (
    <span className="absolute right-2 top-2">
      <Icon className={cn("h-4 w-4", correct ? "text-success" : "text-danger")} aria-hidden />
      <span className="sr-only">{correct ? "Right answer" : "Your answer"}</span>
    </span>
  );
}

/** A choice as it was written on its button, or its other side. */
function ChoiceText({ option, other = false }: { option: ExerciseOption; other?: boolean }) {
  const text = other ? option.counterpart : option.text;
  return Boolean(option.isArabic) !== other ? (
    <ArabicText as="span" className="text-base leading-normal">
      {text}
    </ArabicText>
  ) : (
    <span className="font-semibold">{text}</span>
  );
}

/** The whole word once a question is answered: Arabic, how to say it, meaning. */
function AnswerWord({ word }: { word: NonNullable<ExerciseQuestion["answerWord"]> }) {
  return (
    <span className="flex flex-wrap items-center gap-x-1.5">
      <ArabicText as="span" className="text-lg font-semibold leading-normal text-foreground">
        {word.arabic}
      </ArabicText>
      {word.pronunciation ? (
        <span lang="ar-Latn" className="italic">
          {word.pronunciation}
        </span>
      ) : null}
      <span className="font-semibold text-foreground">{word.english}</span>
    </span>
  );
}

/**
 * Slide-up feedback bar shown after answering. The continue button is
 * auto-focused so Enter/Space advances to the next card.
 */
function FeedbackBar({
  correct,
  message,
  detail,
  word,
  onContinue,
}: {
  correct: boolean;
  message?: string;
  detail?: React.ReactNode;
  /** Arabic word to pronounce when the answer is revealed (autoplay pref). */
  word?: string;
  onContinue: () => void;
}) {
  const continueRef = useRef<HTMLButtonElement>(null);
  const messageId = useId();

  // The chime + haptic fire in the answer tap handler (not here): running
  // them synchronously inside the user gesture keeps the browser's user-
  // activation guarantees for audio and vibration and lands the feedback on
  // the same frame as the press.
  useEffect(() => {
    continueRef.current?.focus();
    // Start as the answer chime fades (it lasts ~0.3s) so the word is
    // clearly tied to this answer; it is cut off the moment the learner
    // moves on, so it can never spill into the next question.
    autoplayWord(word, ANSWER_WORD_DELAY_MS);
    return stopAutoplay;
    // Autoplay should fire exactly once, when the bar first appears.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <>
      {/* Reserves space under the question so the fixed sheet on phones
          never covers the revealed correct answer. */}
      <div className="h-32 sm:hidden" aria-hidden />
      <div
        className={cn(
          "feedback-enter flex flex-wrap items-center justify-between gap-3 border p-4",
          "fixed inset-x-0 bottom-0 z-40 rounded-t-2xl border-x-0 border-b-0 pb-[max(1rem,env(safe-area-inset-bottom))] shadow-[0_-8px_24px_rgb(0_0_0/0.15)]",
          "sm:static sm:z-auto sm:mt-6 sm:rounded-[10px] sm:border sm:pb-4 sm:shadow-none",
          correct
            ? "border-success/50 bg-success-soft"
            : "border-danger/50 bg-danger-soft",
        )}
      >
        <div className="flex min-w-0 flex-1 items-center gap-3">
          <span
            className={cn(
              "flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-primary-foreground",
              correct ? "bg-success" : "bg-danger",
            )}
          >
            {correct ? (
              <Check className="h-5 w-5" aria-hidden />
            ) : (
              <X className="h-5 w-5" aria-hidden />
            )}
          </span>
          <div className="min-w-0" id={messageId}>
            <p
              className={cn(
                "text-sm font-bold",
                correct ? "text-success" : "text-danger",
              )}
            >
              {message ?? (correct ? "Correct!" : "Not quite — keep going.")}
            </p>
            {detail ? (
              <div className="text-sm text-foreground-soft">{detail}</div>
            ) : null}
          </div>
        </div>
        <button
          ref={continueRef}
          type="button"
          // Focus lands here, so a screen reader reads the result with it.
          aria-describedby={messageId}
          onClick={onContinue}
          className={cn(
            "btn-chunky rounded-[14px] px-6 py-2.5 text-sm font-bold text-primary-foreground focus-ring",
            correct
              ? "btn-chunky-success bg-success"
              : "btn-chunky-danger bg-danger",
          )}
        >
          Continue →
        </button>
      </div>
    </>
  );
}

/** The number that picks this answer, shown only where there's a keyboard. */
function KeyHint({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <kbd className={cn("key-hint", className)} aria-hidden>
      {children}
    </kbd>
  );
}

/** Shared chunky styling for tappable answer options. */
function optionClasses(
  answered: boolean,
  isCorrect: boolean,
  isSelected: boolean,
): string {
  const base =
    "btn-chunky relative rounded-[14px] border-2 text-center focus-ring";
  if (!answered)
    return cn(base, "border-hairline bg-background-soft hover:bg-muted");
  if (isCorrect) return cn(base, "answer-pop border-success bg-success-soft");
  if (isSelected) return cn(base, "answer-shake border-danger bg-danger-soft");
  return cn(base, "border-hairline bg-background-soft opacity-50");
}

function QuestionView({
  question,
  onAnswer,
}: {
  question: ExerciseQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  switch (question.kind) {
    case "flashcard":
      return <FlashcardView question={question} onAnswer={onAnswer} />;
    case "fill-blank-translit":
      return <FillBlankView question={question} onAnswer={onAnswer} />;
    case "gender-quiz":
    case "multiple-choice-en-to-ar":
    case "multiple-choice-ar-to-en":
    case "multiple-choice-translit-to-ar":
    case "listening":
      return <MultipleChoiceView question={question} onAnswer={onAnswer} />;
    case "ordering":
      return <OrderingView question={question} onAnswer={onAnswer} />;
    case "match-pairs":
      return <MatchPairsView question={question} onAnswer={onAnswer} />;
    case "which-letter":
      return <WhichLetterView question={question} onAnswer={onAnswer} />;
    case "connecting-letters":
      return <ConnectingLettersView question={question} onAnswer={onAnswer} />;
    case "cloze":
      return <ClozeView question={question} onAnswer={onAnswer} />;
  }
}

/**
 * Ungraded "meet this word" card: everything on one face, one Next button.
 * Used before a word's first graded question so nobody is asked to mark
 * themselves on something they have never seen.
 */
function IntroCardView({
  question,
  onNext,
}: {
  question: ExerciseQuestion;
  onNext: () => void;
}) {
  const nextRef = useRef<HTMLButtonElement>(null);
  const settled = useCardSettled();
  useEffect(() => {
    nextRef.current?.focus({ preventScroll: true });
  }, []);

  return (
    <div className="surface p-4 text-center sm:p-10">
      <p className="chip mx-auto w-fit bg-accent-gold-soft text-foreground">
        New · read, then continue
      </p>
      <div className="mt-4 flex flex-col items-center gap-3 rounded-[14px] border-2 border-hairline bg-background-soft p-6 sm:mt-6 sm:p-8">
        {question.promptArabic ? (
          <ArabicText
            variant="display"
            className={cn(
              "w-full max-w-full break-words px-1 leading-relaxed text-balance",
              arabicDisplaySize(question.promptArabic),
            )}
          >
            {question.promptArabic}
          </ArabicText>
        ) : null}
        {question.promptHint ? (
          <TranslitReveal text={question.promptHint} />
        ) : null}
        {question.promptArabic && question.showAudio !== false ? (
          <SpeakerButton
            arabic={question.audioArabic ?? question.promptArabic}
            label={speakerLabelFor(question)}
            size="sm"
            showUnavailable
          />
        ) : null}
        <p className="mt-1 w-full max-w-full break-words px-1 text-2xl font-semibold leading-snug tracking-tight text-balance sm:text-3xl">
          {question.prompt}
        </p>
        {question.answerForms?.length ? (
          <dl className="grid w-full max-w-md grid-cols-[auto_1fr_auto] items-center gap-x-3 gap-y-1 text-left text-sm">
            {question.answerForms.map((form) => (
              <div key={form.label} className="contents">
                <dt className="text-xs font-semibold text-muted-foreground">{form.label}</dt>
                <dd className="text-foreground-soft">
                  <span lang="ar-Latn" className="italic">{form.pronunciation}</span> · {form.english}
                </dd>
                <dd className="text-right">
                  <ArabicText className="text-xl leading-normal text-foreground">{form.arabic}</ArabicText>
                </dd>
              </div>
            ))}
          </dl>
        ) : null}
        {question.answerDetail ? (
          <p className="max-w-xl text-sm leading-6 text-foreground-soft">
            {question.answerDetail}
          </p>
        ) : null}
        {question.sourceLabel ? (
          <p className="text-xs font-medium text-muted-foreground">
            Source: {question.sourceLabel}
          </p>
        ) : null}
      </div>
      <button
        ref={nextRef}
        type="button"
        onClick={() => {
          if (settled()) onNext();
        }}
        className="btn-chunky btn-chunky-primary mt-6 w-full rounded-[14px] bg-primary px-4 py-2.5 text-sm font-bold text-primary-foreground focus-ring"
      >
        Next →
      </button>
    </div>
  );
}

function FlashcardView({
  question,
  onAnswer,
}: {
  question: ExerciseQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const [flipped, setFlipped] = useState(false);
  const lastFlipRef = useRef(0);
  // Absorb double-taps: a second tap while the card is still turning would
  // reverse the flip and read as "the card didn't flip".
  function toggleFlip() {
    const now = Date.now();
    if (now - lastFlipRef.current < 550) return;
    lastFlipRef.current = now;
    if (!flipped) autoplayWord(question.audioArabic ?? question.promptArabic);
    setFlipped((f) => !f);
  }
  const settled = useCardSettled();
  function grade(correct: boolean) {
    if (!settled()) return;
    answerFeedback(correct);
    onAnswer(correct);
  }
  useChoiceKeys(2, true, (index) => grade(index === 1), toggleFlip);
  // The hidden side is out of reach (see .flip-face), so focus follows the flip.
  const frontRef = useRef<HTMLButtonElement>(null);
  const backRef = useRef<HTMLButtonElement>(null);
  const flippedOnce = useRef(false);
  useEffect(() => {
    if (flipped) flippedOnce.current = true;
    if (flippedOnce.current) (flipped ? backRef : frontRef).current?.focus({ preventScroll: true });
  }, [flipped]);

  return (
    <div className="surface p-4 text-center sm:p-10">
      <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {flipped ? "English" : "Arabic"}
      </p>
      <div
        className={cn(
          "flip-scene relative mt-4 w-full sm:mt-6",
          question.answerForms?.length || question.answerNotes?.length
            ? "h-[22rem] sm:h-[26rem]"
            : flashcardSceneSize(question.promptArabic, question.prompt),
        )}
      >
        <div className={cn("flip-inner absolute inset-0", flipped && "is-flipped")}>
          <button
            ref={frontRef}
            type="button"
            onClick={toggleFlip}
            className="flip-face btn-chunky absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-[14px] border-2 border-hairline bg-background-soft p-6 hover:border-primary/50 hover:bg-muted/70 focus-ring sm:p-8"
          >
            <ArabicText
              variant="display"
              className={cn(
                "w-full max-w-full break-words px-1 leading-relaxed text-balance",
                arabicDisplaySize(question.promptArabic),
              )}
            >
              {question.promptArabic}
            </ArabicText>
            <p className="mt-2 text-xs font-medium text-muted-foreground">
              Tap card to show English <KeyHint className="ml-1">Space</KeyHint>
            </p>
          </button>
          <button
            ref={backRef}
            type="button"
            onClick={toggleFlip}
            className="flip-face flip-face-back btn-chunky btn-chunky-primary absolute inset-0 flex cursor-pointer flex-col items-center justify-center gap-3 rounded-[14px] border-2 border-primary/30 bg-primary/5 p-6 focus-ring sm:p-8"
          >
            <p
              className={cn(
                "w-full max-w-full break-words px-1 font-semibold leading-snug tracking-tight text-balance",
                englishDisplaySize(question.prompt),
              )}
            >
              {question.prompt}
            </p>
            {question.promptHint ? (
              <p className="text-sm italic text-muted-foreground" lang="ar-Latn">
                {question.promptHint}
              </p>
            ) : null}
            {question.answerDetail ? (
              <p className="mt-1 max-w-xl text-sm leading-6 text-foreground-soft">
                {question.answerDetail}
              </p>
            ) : null}
            {question.answerForms?.length ? (
              <dl className="grid w-full max-w-md grid-cols-[auto_1fr] gap-x-3 gap-y-0.5 text-left text-sm">
                {question.answerForms.map((form) => (
                  <div key={form.label} className="contents">
                    <dt className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      {form.label}
                    </dt>
                    <dd className="text-foreground-soft">
                      <span lang="ar-Latn" className="italic">{form.pronunciation}</span> · {form.english}
                    </dd>
                  </div>
                ))}
              </dl>
            ) : null}
            {question.answerNotes?.length ? (
              <ul className="max-w-md space-y-0.5 text-xs leading-5 text-muted-foreground">
                {question.answerNotes.map((note) => (
                  <li key={note}>
                    <Prose text={note} />
                  </li>
                ))}
              </ul>
            ) : null}
            {question.sourceLabel ? (
              <p className="mt-1 text-xs font-medium text-muted-foreground">
                Source: {question.sourceLabel}
              </p>
            ) : null}
            <p className="mt-2 text-xs font-medium text-muted-foreground">
              Tap card to show Arabic <KeyHint className="ml-1">Space</KeyHint>
            </p>
          </button>
        </div>
      </div>
      {!flipped ? (
        <div className="mt-3 flex items-center justify-center gap-3">
          {question.promptHint ? (
            <TranslitReveal text={question.promptHint} />
          ) : null}
          {question.promptArabic && question.showAudio !== false ? (
            <SpeakerButton
              arabic={question.audioArabic ?? question.promptArabic}
              label={speakerLabelFor(question)}
              size="sm"
              showUnavailable
            />
          ) : null}
        </div>
      ) : null}
      <div className="mt-6 grid grid-cols-2 gap-3">
        <button
          type="button"
          aria-keyshortcuts="1"
          onClick={() => grade(false)}
          className="btn-chunky btn-chunky-danger rounded-[14px] border-2 border-danger bg-danger-soft px-4 py-2.5 text-sm font-bold text-foreground focus-ring"
        >
          <X className="mr-1 inline h-4 w-4" />
          Got it wrong <KeyHint className="ml-1.5">1</KeyHint>
        </button>
        <button
          type="button"
          aria-keyshortcuts="2"
          onClick={() => grade(true)}
          className="btn-chunky btn-chunky-success rounded-[14px] bg-success px-4 py-2.5 text-sm font-bold text-primary-foreground focus-ring"
        >
          <Check className="mr-1 inline h-4 w-4" />
          Got it right <KeyHint className="ml-1.5">2</KeyHint>
        </button>
      </div>
    </div>
  );
}

const LISTEN_OWNER = "listen";
/** A breath between the card arriving and the word, so its start isn't missed. */
const LISTEN_DELAY_MS = 350;

/**
 * The word to listen to: a big play button and nothing to read. Someone who
 * can't listen right now can show the word and answer it as usual.
 */
function ListenPrompt({ question, answered }: { question: ExerciseQuestion; answered: boolean }) {
  const url = getAudioForWord(question.audioArabic ?? "")?.url;
  const status = useWordPlayerStatus(LISTEN_OWNER);
  const autoplay = useAutoplayPreference();
  const [autoplayOnArrival] = useState(autoplay === "on");
  const [tapped, setTapped] = useState(false);
  const [shown, setShown] = useState(false);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // Space or Enter plays it again without reaching for the mouse.
    buttonRef.current?.focus({ preventScroll: true });
    if (url && autoplayOnArrival) playWordUrl(url, LISTEN_OWNER, { delayMs: LISTEN_DELAY_MS });
    return () => stopWord(LISTEN_OWNER);
  }, [autoplayOnArrival, url]);
  useEffect(() => {
    if (answered) stopWord(LISTEN_OWNER);
  }, [answered]);

  // Browsers refuse to start sound before the first tap; that isn't a fault.
  const failed = status === "error" && tapped;
  const word = question.answerWord;
  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label="Play the word"
        onClick={() => {
          if (!url) return;
          setTapped(true);
          trackEvent("audio_played", { source: "word", mode: "recording" });
          playWordUrl(url, LISTEN_OWNER);
        }}
        className={cn(
          "btn-chunky btn-chunky-primary mx-auto mt-3 flex h-24 w-24 items-center justify-center rounded-full bg-primary text-primary-foreground focus-ring",
          status === "playing" && "listen-playing",
        )}
      >
        {status === "loading" && tapped ? (
          <Loader2 className="h-10 w-10 animate-spin" aria-hidden />
        ) : (
          <Volume2 className="h-10 w-10" aria-hidden />
        )}
      </button>
      {failed ? (
        <p role="status" className="mt-3 text-sm text-danger">
          The recording won&apos;t play. Check your connection, or show the word.
        </p>
      ) : null}
      {shown && word ? (
        <div className="mt-3">
          <ArabicText variant="display" className={cn("leading-relaxed", arabicDisplaySize(word.arabic))}>
            {word.arabic}
          </ArabicText>
          {word.pronunciation ? (
            <p lang="ar-Latn" className="text-sm italic text-muted-foreground">
              {word.pronunciation}
            </p>
          ) : null}
        </div>
      ) : (
        // Hidden, not removed, once answered: the answers must not jump up.
        <button
          type="button"
          onClick={() => setShown(true)}
          className={cn(
            "tap-target mt-4 rounded text-sm text-muted-foreground underline underline-offset-4 hover:text-foreground focus-ring",
            answered && "invisible",
          )}
        >
          Can&apos;t listen now? Show the word
        </button>
      )}
    </>
  );
}

function MultipleChoiceView({
  question,
  onAnswer,
}: {
  question: ExerciseQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  function choose(id: string) {
    if (selected !== null) return;
    answerFeedback(id === question.correctAnswerId);
    setSelected(id);
  }
  useChoiceKeys(question.options?.length ?? 0, selected === null, (index) => {
    const option = question.options?.[index];
    if (option) choose(option.id);
  });
  const correct = selected === question.correctAnswerId;
  const correctOption = question.options?.find(
    (o) => o.id === question.correctAnswerId,
  );
  const chosen = question.options?.find((o) => o.id === selected);

  return (
    <div className="surface p-4 sm:p-8">
      <div className="text-center">
        {question.kind === "listening" ? (
          <ListenPrompt question={question} answered={selected !== null} />
        ) : null}
        {question.promptArabic ? (
          <>
            <ArabicText
              variant="display"
              className={cn(
                "w-full max-w-full break-words leading-relaxed text-balance",
                arabicDisplaySize(question.promptArabic),
              )}
            >
              {question.promptArabic}
            </ArabicText>
            {question.showAudio !== false ? (
              <div className="mt-2 flex justify-center">
                <SpeakerButton
                  arabic={question.promptArabic}
                  label={speakerLabelFor(question)}
                  size="sm"
                  showUnavailable
                />
              </div>
            ) : null}
          </>
        ) : null}
        <p className="mt-2 text-base font-medium">{question.prompt}</p>
        {question.promptHint ? (
          question.kind === "multiple-choice-translit-to-ar" ? (
            // For translit→Arabic, the prompt itself is already the
            // transliteration; the hint stores the English meaning, not a
            // pronunciation, so use English-appropriate label and lang.
            <TranslitReveal
              text={question.promptHint}
              hiddenLabel="Show meaning"
              lang=""
            />
          ) : (
            <TranslitReveal text={question.promptHint} />
          )
        ) : null}
      </div>

      <div className="mt-4 grid grid-cols-1 gap-2.5 sm:mt-6 sm:grid-cols-2 sm:gap-3">
        {question.options?.map((opt, optIndex) => {
          const isCorrect = opt.id === question.correctAnswerId;
          const isSelected = opt.id === selected;
          return (
            <div key={opt.id} className="flex flex-col gap-1">
              <button
                type="button"
                disabled={selected !== null}
                aria-keyshortcuts={String(optIndex + 1)}
                onClick={() => choose(opt.id)}
                className={cn(
                  "p-3 sm:p-4 md:px-9",
                  optionClasses(selected !== null, isCorrect, isSelected),
                )}
              >
                {selected === null ? <KeyHint className="absolute left-2 top-2">{optIndex + 1}</KeyHint> : null}
              <AnswerMark answered={selected !== null} correct={isCorrect} chosen={isSelected} />
                {opt.isArabic ? (
                  <ArabicText
                    variant="display"
                    className={cn(
                      "w-full max-w-full break-words leading-relaxed text-balance",
                      arabicOptionSize(opt.text),
                    )}
                  >
                    {opt.text}
                  </ArabicText>
                ) : (
                  <span className="text-base font-semibold">{opt.text}</span>
                )}
              </button>
              {opt.isArabic && opt.translit ? (
                <TranslitReveal text={opt.translit} variant="inline" />
              ) : null}
            </div>
          );
        })}
      </div>

      {selected ? (
        <FeedbackBar
          correct={correct}
          word={
            question.promptArabic ??
            question.audioArabic ??
            (correctOption?.isArabic ? correctOption.text : undefined)
          }
          detail={
            question.answerWord ? (
              <>
                <AnswerWord word={question.answerWord} />
                {!correct && chosen?.counterpart ? (
                  <span className="mt-0.5 block text-xs">
                    You chose <ChoiceText option={chosen} />: <ChoiceText option={chosen} other />
                  </span>
                ) : null}
              </>
            ) : !correct && correctOption ? (
              <span>
                Answer: <span className="font-semibold">{correctOption.text}</span>
              </span>
            ) : undefined
          }
          onContinue={() => onAnswer(correct)}
        />
      ) : null}
    </div>
  );
}

function FillBlankView({
  question,
  onAnswer,
}: {
  question: ExerciseQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const [value, setValue] = useState("");
  const [submitted, setSubmitted] = useState<null | boolean>(null);

  function submit() {
    const ok = checkFillBlankAnswer(value, question.acceptableAnswers ?? []);
    answerFeedback(ok);
    setSubmitted(ok);
  }

  return (
    <div className="surface p-4 sm:p-8">
      <div className="text-center">
        <ArabicText
          variant="display"
          className={cn(
            "w-full break-words leading-relaxed text-balance",
            arabicDisplaySize(question.promptArabic),
          )}
        >
          {question.promptArabic}
        </ArabicText>
        <p className="mt-2 text-base font-medium">{question.prompt}</p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (submitted === null) submit();
        }}
        className="mt-6"
      >
        <input
          autoFocus
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={submitted !== null}
          placeholder="Type the transliteration"
          aria-label="Transliteration"
          className="input w-full text-center disabled:opacity-60"
          lang="ar-Latn"
        />

        {submitted === null ? (
          <button
            type="submit"
            className="btn-chunky btn-chunky-primary mt-4 w-full rounded-[14px] bg-primary py-2.5 text-sm font-bold text-primary-foreground focus-ring"
          >
            Submit
          </button>
        ) : null}
      </form>
      {submitted !== null ? (
        <FeedbackBar
          correct={submitted}
          word={question.promptArabic}
          detail={
            !submitted ? (
              <span>
                Answer:{" "}
                <span className="font-semibold">
                  {question.acceptableAnswers?.[0] ?? ""}
                </span>
              </span>
            ) : undefined
          }
          onContinue={() => onAnswer(submitted)}
        />
      ) : null}
    </div>
  );
}

function OrderingView({
  question,
  onAnswer,
}: {
  question: ExerciseQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const original = useMemo(
    () => question.options?.map((o) => o.id) ?? [],
    [question.options],
  );
  const [order, setOrder] = useState<string[]>(original);
  const [submitted, setSubmitted] = useState<null | boolean>(null);

  function move(id: string, delta: number) {
    const i = order.indexOf(id);
    if (i < 0) return;
    const j = i + delta;
    if (j < 0 || j >= order.length) return;
    const next = [...order];
    [next[i], next[j]] = [next[j], next[i]];
    setOrder(next);
  }

  function submit() {
    const ok = checkOrderingAnswer(order, question.correctOrder ?? []);
    answerFeedback(ok);
    setSubmitted(ok);
  }

  const optionMap = new Map(question.options?.map((o) => [o.id, o]));

  return (
    <div className="surface p-4 sm:p-8">
      <p className="text-base font-medium">{question.prompt}</p>
      <ul className="mt-4 space-y-2">
        {order.map((id, i) => {
          const opt = optionMap.get(id)!;
          return (
            <li
              key={id}
              className="flex items-center gap-2 tile px-2.5 py-1.5 sm:gap-3 sm:px-3 sm:py-2"
            >
              <span className="w-6 text-right text-xs tabular-nums text-muted-foreground">
                {i + 1}.
              </span>
              <div className="flex-1 min-w-0">
                <ArabicText
                  variant="display"
                  className={cn(
                    "w-full break-words leading-relaxed",
                    arabicOptionSize(opt.text),
                  )}
                >
                  {opt.text}
                </ArabicText>
                {opt.translit ? (
                  <TranslitReveal
                    text={opt.translit}
                    variant="inline"
                    className="mt-0.5 text-left"
                  />
                ) : null}
              </div>
              <button
                type="button"
                onClick={() => move(id, -1)}
                disabled={i === 0 || submitted !== null}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-hairline bg-background-soft text-base hover:bg-muted disabled:opacity-40 focus-ring sm:h-8 sm:w-8 sm:text-xs"
                aria-label={`Move ${opt.translit ?? opt.text} up`}
              >
                ↑
              </button>
              <button
                type="button"
                onClick={() => move(id, 1)}
                disabled={i === order.length - 1 || submitted !== null}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-hairline bg-background-soft text-base hover:bg-muted disabled:opacity-40 focus-ring sm:h-8 sm:w-8 sm:text-xs"
                aria-label={`Move ${opt.translit ?? opt.text} down`}
              >
                ↓
              </button>
            </li>
          );
        })}
      </ul>

      {submitted === null ? (
        <button
          type="button"
          onClick={submit}
          className="btn-chunky btn-chunky-primary mt-4 w-full rounded-[14px] bg-primary py-2.5 text-sm font-bold text-primary-foreground focus-ring"
        >
          Check
        </button>
      ) : (
        <FeedbackBar
          correct={submitted}
          message={submitted ? "Correct!" : "Not quite — order is off."}
          onContinue={() => onAnswer(submitted)}
        />
      )}
    </div>
  );
}

/**
 * Tap one Arabic card, then tap an English card to pair them. Wrong matches
 * flash red and the user keeps trying; the question is "correct" only if
 * every pair was matched without an error.
 */
function MatchPairsView({
  question,
  onAnswer,
}: {
  question: ExerciseQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const pairs = useMemo(() => question.pairs ?? [], [question.pairs]);

  // Independently shuffle each side so the matching isn't order-trivial.
  const leftItems = useMemo(
    () => deterministicShuffle(pairs, question.id, "L"),
    [pairs, question.id],
  );
  const rightItems = useMemo(
    () => deterministicShuffle(pairs, question.id, "R"),
    [pairs, question.id],
  );

  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [selectedRight, setSelectedRight] = useState<string | null>(null);
  const [matched, setMatched] = useState<Record<string, string>>({});
  const [wrongPulse, setWrongPulse] = useState<{
    left?: string;
    right?: string;
  }>({});
  const [errorCount, setErrorCount] = useState(0);

  function tryResolve(leftId: string, rightId: string) {
    if (leftId === rightId) {
      const isLast = Object.keys(matched).length + 1 === pairs.length;
      if (isLast) {
        answerFeedback(errorCount === 0);
      } else {
        playSound("match");
        haptic("tap");
      }
      setMatched((m) => ({ ...m, [leftId]: rightId }));
      setSelectedLeft(null);
      setSelectedRight(null);
    } else {
      playSound("wrong");
      haptic("wrong");
      setWrongPulse({ left: leftId, right: rightId });
      setErrorCount((c) => c + 1);
      setTimeout(() => {
        setWrongPulse({});
        setSelectedLeft(null);
        setSelectedRight(null);
      }, 700);
    }
  }

  function selectLeft(id: string) {
    if (matched[id] || wrongPulse.left || wrongPulse.right) return;
    if (selectedLeft === id) {
      setSelectedLeft(null);
      return;
    }
    setSelectedLeft(id);
    if (selectedRight) tryResolve(id, selectedRight);
  }

  function selectRight(id: string) {
    if (Object.values(matched).includes(id) || wrongPulse.left || wrongPulse.right)
      return;
    if (selectedRight === id) {
      setSelectedRight(null);
      return;
    }
    setSelectedRight(id);
    if (selectedLeft) tryResolve(selectedLeft, id);
  }

  const allMatched = Object.keys(matched).length === pairs.length;
  const noErrors = errorCount === 0;

  return (
    <div className="surface p-4 sm:p-8">
      <p className="text-base font-medium text-center">{question.prompt}</p>
      <p className="mt-1 text-center text-xs text-muted-foreground">
        Tap one from each column.
      </p>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:mt-6 sm:gap-3">
        <ul className="flex flex-col gap-2">
          {leftItems.map((p) => (
            <MatchCard
              key={p.id + "L"}
              pair={p}
              side="left"
              selected={selectedLeft === p.id}
              matched={!!matched[p.id]}
              wrong={wrongPulse.left === p.id}
              onClick={() => selectLeft(p.id)}
            />
          ))}
        </ul>
        <ul className="flex flex-col gap-2">
          {rightItems.map((p) => (
            <MatchCard
              key={p.id + "R"}
              pair={p}
              side="right"
              selected={selectedRight === p.id}
              matched={Object.values(matched).includes(p.id)}
              wrong={wrongPulse.right === p.id}
              onClick={() => selectRight(p.id)}
            />
          ))}
        </ul>
      </div>

      {allMatched ? (
        <FeedbackBar
          correct={noErrors}
          message={
            noErrors
              ? "All matched on the first try!"
              : `All matched — ${errorCount} miss${errorCount === 1 ? "" : "es"}.`
          }
          onContinue={() =>
            onAnswer(checkMatchPairsAnswer(matched, pairs) && noErrors)
          }
        />
      ) : null}
    </div>
  );
}

function MatchCard({
  pair,
  side,
  selected,
  matched,
  wrong,
  onClick,
}: {
  pair: MatchPair;
  side: "left" | "right";
  selected: boolean;
  matched: boolean;
  wrong: boolean;
  onClick: () => void;
}) {
  const isArabic = side === "left" ? pair.leftIsArabic : pair.rightIsArabic;
  const text = side === "left" ? pair.leftText : pair.rightText;
  const translit = side === "left" ? pair.leftTranslit : pair.rightTranslit;
  let style = "border-hairline bg-background-soft hover:bg-muted";
  if (matched) style = "answer-pop border-success bg-success-soft opacity-70";
  else if (wrong) style = "answer-shake border-danger bg-danger-soft";
  else if (selected) style = "border-primary bg-primary/10";
  return (
    <li className="flex min-w-0 flex-1">
      <button
        type="button"
        onClick={onClick}
        disabled={matched}
        aria-pressed={selected}
        className={cn(
          // A shared minimum height keeps the columns visually steady, while
          // h-full lets a row grow rather than clipping a long paired form.
          "btn-chunky flex h-full min-h-16 w-full min-w-0 flex-col items-center justify-center rounded-[14px] border-2 px-2 py-1.5 text-center focus-ring sm:min-h-28 sm:p-3",
          style,
        )}
      >
        {isArabic ? (
          <ArabicText
            variant="display"
            className={cn(
              "w-full break-words leading-relaxed text-balance",
              arabicOptionSize(text),
            )}
          >
            {text}
          </ArabicText>
        ) : (
          <span className="w-full min-w-0 break-words text-sm font-semibold leading-snug sm:text-base">
            {text}
          </span>
        )}
        {translit ? (
          <p
            className="mt-1 w-full min-w-0 break-words text-xs italic leading-snug text-muted-foreground"
            lang="ar-Latn"
          >
            {translit}
          </p>
        ) : null}
      </button>
    </li>
  );
}

/** Pure UI version of MultipleChoiceView, but the prompt is a large isolated
 *  Arabic glyph (no English meaning), and the four options are letter names.
 */
function WhichLetterView({
  question,
  onAnswer,
}: {
  question: ExerciseQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  function choose(id: string) {
    if (selected !== null) return;
    answerFeedback(id === question.correctAnswerId);
    setSelected(id);
  }
  useChoiceKeys(question.options?.length ?? 0, selected === null, (index) => {
    const option = question.options?.[index];
    if (option) choose(option.id);
  });
  const correct = selected === question.correctAnswerId;
  const correctOption = question.options?.find(
    (o) => o.id === question.correctAnswerId,
  );

  return (
    <div className="surface p-4 sm:p-8">
      <div className="text-center">
        <ArabicText
          variant="display"
          className="text-6xl sm:text-8xl text-foreground"
        >
          {question.promptArabic}
        </ArabicText>
        <p className="mt-4 text-base font-medium">{question.prompt}</p>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {question.options?.map((opt, optIndex) => {
          const isCorrect = opt.id === question.correctAnswerId;
          const isSelected = opt.id === selected;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={selected !== null}
              aria-keyshortcuts={String(optIndex + 1)}
                onClick={() => choose(opt.id)}
              className={cn(
                "p-4 md:pt-8",
                optionClasses(selected !== null, isCorrect, isSelected),
              )}
            >
              {selected === null ? <KeyHint className="absolute left-2 top-2">{optIndex + 1}</KeyHint> : null}
              <AnswerMark answered={selected !== null} correct={isCorrect} chosen={isSelected} />
              <span className="text-base font-semibold" lang="ar-Latn">
                {opt.text}
              </span>
            </button>
          );
        })}
      </div>

      {selected ? (
        <FeedbackBar
          correct={correct}
          detail={
            !correct && correctOption ? (
              <span>
                Answer:{" "}
                <span className="font-semibold" lang="ar-Latn">
                  {correctOption.text}
                </span>
              </span>
            ) : undefined
          }
          onContinue={() => onAnswer(correct)}
        />
      ) : null}
    </div>
  );
}

/**
 * Cloze: the prompt is an English sentence; the Arabic phrase is rendered
 * with the missing word replaced by a blank (rendered as ____ until the
 * user picks an option, at which point the blank is filled in).
 */
function ClozeView({
  question,
  onAnswer,
}: {
  question: ExerciseQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  function choose(id: string) {
    if (selected !== null) return;
    answerFeedback(id === question.correctAnswerId);
    setSelected(id);
  }
  useChoiceKeys(question.options?.length ?? 0, selected === null, (index) => {
    const option = question.options?.[index];
    if (option) choose(option.id);
  });
  const correctOption = question.options?.find(
    (o) => o.id === question.correctAnswerId,
  );
  const correct = selected === question.correctAnswerId;

  // While unanswered, show the blank as ____. After answering, fill in with
  // either the user's wrong choice (so they see the mistake) or the right one.
  const fill =
    selected === null
      ? "____"
      : (question.options?.find((o) => o.id === selected)?.text ?? "____");
  const before = question.clozeBefore ?? "";
  const after = question.clozeAfter ?? "";

  return (
    <div className="surface p-4 sm:p-8">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Meaning
        </p>
        <p className="mt-1 text-base font-semibold text-foreground">
          {question.prompt}
        </p>
        <div className="mt-4">
          <ArabicText
            variant="display"
            className="w-full break-words text-3xl leading-relaxed text-balance sm:text-5xl"
            dir="rtl"
          >
            {before}
            {before ? " " : ""}
            <span
              className={cn(
                "rounded-md px-2",
                selected === null
                  ? "bg-muted text-foreground-soft"
                  : correct
                    ? "bg-success-soft text-success"
                    : "bg-danger-soft text-danger",
              )}
            >
              {fill}
            </span>
            {after ? " " : ""}
            {after}
          </ArabicText>
          {question.promptHint ? (
            <p
              className="mt-2 text-sm italic text-muted-foreground"
              lang="ar-Latn"
            >
              {question.promptHint} <span className="opacity-60">…</span>
            </p>
          ) : null}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
        {question.options?.map((opt, optIndex) => {
          const isCorrect = opt.id === question.correctAnswerId;
          const isSelected = opt.id === selected;
          return (
            <button
              key={opt.id}
              type="button"
              disabled={selected !== null}
              aria-keyshortcuts={String(optIndex + 1)}
                onClick={() => choose(opt.id)}
              className={cn(
                "p-3 md:pt-8",
                optionClasses(selected !== null, isCorrect, isSelected),
              )}
            >
              {selected === null ? <KeyHint className="absolute left-2 top-2">{optIndex + 1}</KeyHint> : null}
              <AnswerMark answered={selected !== null} correct={isCorrect} chosen={isSelected} />
              <ArabicText
                variant="display"
                className={cn(
                  "w-full break-words leading-relaxed",
                  arabicOptionSize(opt.text),
                )}
              >
                {opt.text}
              </ArabicText>
            </button>
          );
        })}
      </div>

      {selected ? (
        <FeedbackBar
          correct={correct}
          word={correctOption?.text}
          detail={
            !correct && correctOption ? (
              <span>
                Answer:{" "}
                <ArabicText className="text-lg font-semibold">
                  {correctOption.text}
                </ArabicText>
              </span>
            ) : undefined
          }
          onContinue={() => onAnswer(correct)}
        />
      ) : null}
    </div>
  );
}

/**
 * Connecting letters: shows the prompt as a sequence of *disconnected*
 * Arabic letters (the deck builder spaced them out so the renderer doesn't
 * shape them together). The learner picks the correctly-connected word from
 * 4 Arabic options.
 */
function ConnectingLettersView({
  question,
  onAnswer,
}: {
  question: ExerciseQuestion;
  onAnswer: (correct: boolean) => void;
}) {
  const [selected, setSelected] = useState<string | null>(null);
  function choose(id: string) {
    if (selected !== null) return;
    answerFeedback(id === question.correctAnswerId);
    setSelected(id);
  }
  useChoiceKeys(question.options?.length ?? 0, selected === null, (index) => {
    const option = question.options?.[index];
    if (option) choose(option.id);
  });
  const correct = selected === question.correctAnswerId;
  const correctOption = question.options?.find(
    (o) => o.id === question.correctAnswerId,
  );

  return (
    <div className="surface p-4 sm:p-8">
      <p className="text-center text-sm font-medium text-foreground-soft">
        {question.prompt}
      </p>
      <div className="mt-4 text-center">
        <ArabicText
          variant="display"
          // tracking-widest plus the explicit spaces inserted by the deck
          // builder keeps every letter visually isolated from its neighbours
          // so the renderer can't auto-join them.
          className={cn(
            "w-full break-words leading-relaxed tracking-widest",
            arabicOptionSize(question.promptArabic),
          )}
          dir="rtl"
        >
          {question.promptArabic}
        </ArabicText>
        {question.promptHint ? (
          <p className="mt-3 text-sm text-muted-foreground">
            Hint: <span className="font-medium">{question.promptHint}</span>
          </p>
        ) : null}
      </div>

      <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-2">
        {question.options?.map((opt, optIndex) => {
          const isCorrect = opt.id === question.correctAnswerId;
          const isSelected = opt.id === selected;
          return (
            <div key={opt.id} className="flex flex-col gap-1">
              <button
                type="button"
                disabled={selected !== null}
                aria-keyshortcuts={String(optIndex + 1)}
                onClick={() => choose(opt.id)}
                className={cn(
                  "p-3 sm:p-4 md:px-9",
                  optionClasses(selected !== null, isCorrect, isSelected),
                )}
              >
                {selected === null ? <KeyHint className="absolute left-2 top-2">{optIndex + 1}</KeyHint> : null}
              <AnswerMark answered={selected !== null} correct={isCorrect} chosen={isSelected} />
                <ArabicText
                  variant="display"
                  className={cn(
                    "w-full break-words leading-relaxed",
                    arabicOptionSize(opt.text),
                  )}
                >
                  {opt.text}
                </ArabicText>
              </button>
              {opt.translit ? (
                <TranslitReveal text={opt.translit} variant="inline" />
              ) : null}
            </div>
          );
        })}
      </div>

      {selected ? (
        <FeedbackBar
          correct={correct}
          word={correctOption?.text}
          message={correct ? "Correct!" : "Not quite — read the letters again."}
          detail={
            !correct && correctOption ? (
              <span>
                Answer:{" "}
                <ArabicText className="text-lg font-semibold">
                  {correctOption.text}
                </ArabicText>
              </span>
            ) : undefined
          }
          onContinue={() => onAnswer(correct)}
        />
      ) : null}
    </div>
  );
}

/** Tiny LCG used to deterministically shuffle a slice without pulling in a
 *  dependency. The string `salt` parameter mixes into the seed so the same
 *  array can be shuffled differently in two places (e.g. left vs right
 *  columns of a matching exercise). */
function deterministicShuffle<T>(arr: T[], baseSeed: string, salt: string): T[] {
  const a = [...arr];
  let s = 0;
  for (let i = 0; i < baseSeed.length; i++) s = (s * 31 + baseSeed.charCodeAt(i)) | 0;
  for (let i = 0; i < salt.length; i++) s = (s * 31 + salt.charCodeAt(i)) | 0;
  s = (s % 233280) || 1;
  if (s < 0) s += 233280;
  for (let i = a.length - 1; i > 0; i--) {
    s = (s * 9301 + 49297) % 233280;
    const j = Math.floor((s / 233280) * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
