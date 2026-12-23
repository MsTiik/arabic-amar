"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ChevronRight, Flame } from "lucide-react";

import { AppDialog } from "@/components/app-dialog";
import { ArabicText } from "@/components/arabic-text";
import { SpeakerButton } from "@/components/speaker-button";
import { cn } from "@/lib/cn";
import { getCourseProgress } from "@/lib/course-progress";
import type { CourseProgress } from "@/lib/course-progress";
import { arabicLength, pickHomeWord } from "@/lib/home-word";
import type { HomeWord } from "@/lib/home-word";
import { buildDailyPathPlan, liveStreak, localDateIso, progressActions, useProgress } from "@/lib/progress";
import type { DailyPathStep } from "@/lib/progress";
import type { Topic, VocabEntry } from "@/lib/types";
import { isReturningLearner } from "@/lib/whats-new";

const noopSubscribe = () => () => {};

/**
 * Top of the homepage: a short welcome on a first visit, the dashboard after
 * that. Until saved progress is readable both are in the page, and
 * globals.css shows only the one for this visitor (see learner-status.ts).
 * The dashboard stays blank until then, so nobody sees another word or a
 * count of zero flash past.
 */
export function HomeHero(props: { vocab: VocabEntry[]; topics: Topic[] }) {
  const progress = useProgress();
  const ready = useSyncExternalStore(noopSubscribe, () => true, () => false);
  if (ready) {
    return isReturningLearner(progress) ? (
      <DashboardHero {...props} />
    ) : (
      <FirstVisitHero vocab={props.vocab} />
    );
  }
  return (
    <>
      <div className="first-visit-view">
        <FirstVisitHero vocab={props.vocab} />
      </div>
      <div className="returning-view invisible">
        <DashboardHero {...props} />
      </div>
    </>
  );
}

const HEADING = "text-balance text-[1.75rem] font-bold leading-[1.15] tracking-[-0.025em] sm:text-[2.25rem]";

function FirstVisitHero({ vocab }: { vocab: VocabEntry[] }) {
  const progress = useProgress();
  const picked = useMemo(() => pickHomeWord(progress, vocab), [progress, vocab]);
  return (
    <section className="grid gap-6 lg:grid-cols-2 lg:items-center lg:gap-14 lg:py-8">
      <div>
        <h1 className={cn(HEADING, "lg:text-[2.75rem]")}>
          Learn Quranic Arabic, a few words at a time
        </h1>
        <p className="mt-3 max-w-xl leading-relaxed text-foreground-soft lg:text-lg">
          Short practice sessions with the words and grammar from the AMAR Arabic Programme. Free, no
          sign-up needed.
        </p>
      </div>
      <div>
        <WordCard picked={picked}>
          <Link href="/practice?deck=new" className="btn btn-primary btn-hero focus-ring">
            Start with 10 words
          </Link>
        </WordCard>
        <Link
          href="/read"
          className="mx-auto mt-2 flex min-h-11 w-fit items-center rounded px-3 font-semibold text-primary underline-offset-4 hover:underline focus-ring"
        >
          I can&apos;t read Arabic yet
        </Link>
      </div>
    </section>
  );
}

/** One Arabic word, large, with the main button under it. */
function WordCard({ picked, children }: { picked: HomeWord | null; children: React.ReactNode }) {
  return (
    <div className="surface relative rounded-[20px] px-4 pb-4 pt-3 text-center sm:px-6 sm:pb-6">
      {picked ? <WordFace key={picked.word.id} {...picked} /> : null}
      {children}
    </div>
  );
}

function WordFace({ word, arabic, isNew }: HomeWord) {
  const [revealed, setRevealed] = useState(isNew);
  const length = arabicLength(arabic);
  const face = (
    <>
      <ArabicText
        variant="display"
        as="span"
        className={cn(
          "flex min-h-36 items-center justify-center px-9 pt-5 sm:min-h-44",
          length <= 6
            ? "text-[5.5rem] !leading-[1.5] sm:text-[6.5rem]"
            : length <= 11
              ? "text-[3.5rem] !leading-[1.75] sm:text-[4.5rem]"
              : "text-[2.25rem] !leading-[1.8] sm:text-[2.75rem]",
        )}
      >
        {arabic}
      </ArabicText>
      <span className="flex min-h-20 flex-col items-center justify-center pb-4 leading-snug" aria-live="polite">
        {revealed ? (
          <>
            <span className="text-lg font-semibold text-foreground">{word.english}</span>
            {word.pronunciation ? (
              <span className="text-sm text-muted-foreground">{word.pronunciation}</span>
            ) : null}
          </>
        ) : (
          <span className="text-[0.9375rem] text-muted-foreground">Tap to see the meaning</span>
        )}
      </span>
    </>
  );
  return (
    <>
      {isNew ? (
        <div>{face}</div>
      ) : (
        <button
          type="button"
          onClick={() => setRevealed((shown) => !shown)}
          aria-expanded={revealed}
          className="block w-full cursor-pointer rounded-xl focus-ring"
        >
          {face}
        </button>
      )}
      <SpeakerButton
        arabic={arabic}
        label={revealed ? word.english : undefined}
        className="!absolute right-3 top-3"
      />
    </>
  );
}

/** `vocab` and `topics` are the study set: Level 1 words plus the Level 2 flashcards. */
function DashboardHero({ vocab, topics }: { vocab: VocabEntry[]; topics: Topic[] }) {
  const [goalDialogOpen, setGoalDialogOpen] = useState(false);
  const [goalInput, setGoalInput] = useState("");
  const progress = useProgress();
  const course = getCourseProgress(progress, vocab, topics);
  const dailyPath = buildDailyPathPlan(progress, vocab, topics);
  const picked = useMemo(() => pickHomeWord(progress, vocab), [progress, vocab]);
  const goal = progress.daily.goalCards;
  const seen = progress.daily.today.cardsSeen;
  const goalReached = seen >= goal;
  const ready = dailyPath.steps.filter((step) => step.status === "ready");
  const primary = ready.at(0);
  const freezeJustConsumed = progress.streak.lastFreezeConsumedAt === localDateIso();

  function openGoalDialog() {
    setGoalInput(String(goal));
    setGoalDialogOpen(true);
  }

  function saveGoal(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = Number(goalInput);
    if (!Number.isFinite(parsed) || parsed <= 0) return;
    progressActions.setDailyGoal(parsed);
    setGoalDialogOpen(false);
  }

  return (
    <>
      <section>
        <h1 className={HEADING}>
          {goalReached
            ? "Goal reached. Well done!"
            : picked?.isNew
              ? "Here's a new word for you"
              : "Do you remember this word?"}
        </h1>
        <div className="mt-4 grid gap-6 lg:grid-cols-2 lg:items-center lg:gap-14">
          <WordCard picked={picked}>
            <Link href={primary?.href ?? "/practice"} className="btn btn-primary btn-hero focus-ring">
              {goalReached
                ? "Practise a little more"
                : seen === 0
                  ? "Start today's practice"
                  : "Continue today's practice"}
            </Link>
          </WordCard>

          <div>
            <TodayBar
              seen={seen}
              goal={goal}
              streak={liveStreak(progress)}
              daysOff={progress.streak.freezesAvailable ?? 0}
              onEditGoal={openGoalDialog}
            />
            {freezeJustConsumed ? (
              <p className="mt-3 text-sm text-foreground-soft">
                You missed yesterday, so we used a saved day off. Your streak is safe.
              </p>
            ) : null}
            <ul className="mt-5 divide-y divide-hairline-strong border-y border-hairline-strong">
              {ready.slice(1).map((step) => (
                <StepRow key={step.id} step={step} />
              ))}
              <li className="py-3.5">
                <CourseTotal course={course} />
              </li>
            </ul>
          </div>
        </div>
      </section>

      <AppDialog
        open={goalDialogOpen}
        title="Set daily goal"
        description="Choose how many cards you want to review each day."
        onClose={() => setGoalDialogOpen(false)}
      >
        <form onSubmit={saveGoal} className="space-y-4">
          <label className="block text-sm font-medium text-foreground">
            Cards per day
            <input
              type="number"
              min="1"
              max="200"
              required
              autoFocus
              value={goalInput}
              onChange={(event) => setGoalInput(event.target.value)}
              className="mt-2 w-full rounded-[10px] border border-hairline-strong bg-background px-3 py-2 text-base outline-none focus-ring"
            />
          </label>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setGoalDialogOpen(false)}
              className="btn btn-secondary focus-ring"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="btn btn-primary focus-ring"
            >
              Save goal
            </button>
          </div>
        </form>
      </AppDialog>
    </>
  );
}

/** Quiet "Reset progress" link with its confirmation dialog, shown at the
 *  foot of the homepage so the destructive action sits away from the stats. */
export function ResetProgressButton() {
  const [open, setOpen] = useState(false);

  function resetProgress() {
    progressActions.reset();
    setOpen(false);
  }

  return (
    <>
      <button
        type="button"
        className="tap-target rounded py-2 text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-ring"
        onClick={() => setOpen(true)}
      >
        Reset progress
      </button>
      <AppDialog
        open={open}
        title="Reset all progress?"
        description="This clears your streak, daily stats, and word mastery stored in this browser."
        onClose={() => setOpen(false)}
        tone="danger"
      >
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="btn btn-secondary focus-ring"
          >
            Keep progress
          </button>
          <button
            type="button"
            onClick={resetProgress}
            className="btn bg-danger text-white shadow-[0_2px_0_0_oklch(from_var(--danger)_calc(l-0.14)_c_h)] hover:brightness-105 focus-ring"
          >
            Reset progress
          </button>
        </div>
      </AppDialog>
    </>
  );
}

/** Today's cards as a row of blocks, one per card, with the streak beside it. */
function TodayBar({
  seen,
  goal,
  streak,
  daysOff,
  onEditGoal,
}: {
  seen: number;
  goal: number;
  streak: number;
  daysOff: number;
  onEditGoal: () => void;
}) {
  const done = Math.min(seen, goal);
  // More blocks than this would be too thin to tell apart on a phone.
  const blocks = goal <= 30 ? goal : 0;
  return (
    <div>
      <div className="flex items-center justify-between gap-3 font-semibold">
        <span className="tabular-nums">
          {seen > goal ? `${seen} cards today` : `${seen} of ${goal} cards today`}
        </span>
        {streak > 0 ? (
          <span className="flex items-center gap-1.5 tabular-nums text-accent-amber">
            <Flame className="h-4 w-4 fill-current" aria-hidden />
            {streak} {streak === 1 ? "day" : "days in a row"}
          </span>
        ) : null}
      </div>
      <div
        className="mt-2.5 flex h-3 gap-[3px]"
        role="progressbar"
        aria-label="Today's goal"
        aria-valuemin={0}
        aria-valuemax={goal}
        aria-valuenow={done}
      >
        {blocks > 0 ? (
          Array.from({ length: blocks }, (_, index) => (
            <span
              key={index}
              className={cn("flex-1 rounded-[3px]", index < done ? "bg-accent-gold" : "bg-track")}
            />
          ))
        ) : (
          <span className="flex-1 overflow-hidden rounded-[4px] bg-track">
            <span className="block h-full bg-accent-gold" style={{ width: `${(done / goal) * 100}%` }} />
          </span>
        )}
      </div>
      <div className="mt-2 flex items-center justify-between gap-3 text-sm text-muted-foreground">
        <button
          type="button"
          onClick={onEditGoal}
          className="tap-target rounded py-1 underline-offset-4 hover:underline focus-ring"
        >
          Change goal
        </button>
        {streak > 0 && daysOff > 0 ? (
          <span title="Miss a day and your streak carries on.">
            {daysOff} {daysOff === 1 ? "day" : "days"} off saved
          </span>
        ) : null}
      </div>
    </div>
  );
}

function stepLabel(step: DailyPathStep): { title: string; detail: string } {
  const words = step.count === 1 ? "word" : "words";
  switch (step.id) {
    case "due":
      return { title: `Review ${step.count} ${words}`, detail: "Ready to practise again today" };
    case "weak":
      return { title: `Fix ${step.count} ${words}`, detail: "You missed these recently" };
    case "new":
      return { title: "Learn new words", detail: `${step.count} still to meet` };
    case "lesson":
      return { title: step.title, detail: step.description };
  }
}

function StepRow({ step }: { step: DailyPathStep }) {
  const { title, detail } = stepLabel(step);
  return (
    <li>
      <Link
        href={step.href}
        className="group flex items-center justify-between gap-3 rounded-lg py-3 focus-ring"
      >
        <span className="min-w-0 leading-snug">
          <span className="block font-semibold group-hover:text-primary">{title}</span>
          <span className="block text-sm text-muted-foreground">{detail}</span>
        </span>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5"
          aria-hidden
        />
      </Link>
    </li>
  );
}

function CourseTotal({ course }: { course: CourseProgress }) {
  // Mastering a word takes days, so until the first one this counts words
  // started: a good first session should never read as "0 of 794".
  if (course.masteredWords === 0) {
    return (
      <div className="flex justify-between gap-3">
        <span className="font-semibold">Words started</span>
        <span className="tabular-nums text-foreground-soft">{course.startedWords}</span>
      </div>
    );
  }
  return (
    <div>
      <div className="flex justify-between gap-3">
        <span className="font-semibold">Words mastered</span>
        <span className="tabular-nums text-foreground-soft">
          {course.masteredWords} of {course.totalWords}
        </span>
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-track" aria-hidden>
        <div
          className="h-full min-w-2 rounded-full bg-primary"
          style={{ width: `${course.masteredFraction * 100}%` }}
        />
      </div>
    </div>
  );
}
