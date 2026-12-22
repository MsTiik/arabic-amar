"use client";

import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";

import { ExerciseRunner, type SessionNextStep } from "@/components/exercise-runner";
import { SharePackButton } from "@/components/share-pack-button";
import type { LessonPack } from "@/data/lesson-packs";
import { attemptsToRecord, makeMultipleChoiceDeck } from "@/lib/exercises";
import { buildLessonPackDeck, lessonPackHref, nextLessonPack } from "@/lib/lesson-packs";
import { countReadyTomorrow, nextStepLabel, planNextStep } from "@/lib/next-step";
import { progressActions, useProgress } from "@/lib/progress";
import { loadSession } from "@/lib/saved-session";
import type { ExerciseDeck, VocabEntry } from "@/lib/types";

interface Props {
  pack: LessonPack;
  words: VocabEntry[];
}

const noopSubscribe = () => () => {};

/**
 * A shared lesson link: straight into the pack's session. `children` fill the
 * page until saved progress is readable, because which words need introducing
 * depends on it, and the session must be built (and counted) only once.
 */
export function LessonPackSession({ children, ...props }: Props & { children: ReactNode }) {
  const ready = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  return ready ? <Session {...props} /> : children;
}

function Session({ pack, words }: Props) {
  const router = useRouter();
  const progress = useProgress();
  const slot = lessonPackHref(pack);
  const [saved] = useState(() => loadSession(slot));
  // Built once, so answering a word doesn't reshuffle the running session.
  const [deck, setDeck] = useState<ExerciseDeck>(
    () => saved?.deck ?? buildLessonPackDeck(pack, words, progress),
  );
  const [runKey, setRunKey] = useState(0);

  function nextStep(missedWordIds: string[]): SessionNextStep {
    const ready = countReadyTomorrow(progress, Object.keys(progress.words));
    const detail =
      ready > 0
        ? `Come back tomorrow: ${ready} ${ready === 1 ? "word" : "words"} will be ready to review.`
        : undefined;

    const missed = planNextStep(missedWordIds, []);
    if (missed) {
      const ids = new Set(missed.wordIds);
      return {
        label: nextStepLabel(missed),
        detail,
        onStart: () => {
          setDeck(
            makeMultipleChoiceDeck(
              words.filter((word) => ids.has(word.id)),
              words,
              "ar-to-en",
              { id: `lesson-pack-${pack.slug}-missed`, title: "Words you missed" },
            ),
          );
          setRunKey((key) => key + 1);
        },
      };
    }

    const next = nextLessonPack(pack.slug, progress);
    return {
      label: next ? `Next lesson: ${next.title}` : "Learn 10 more words",
      detail,
      onStart: () => router.push(next ? lessonPackHref(next) : "/practice?deck=new"),
    };
  }

  return (
    <ExerciseRunner
      key={runKey}
      deck={deck}
      slot={slot}
      resume={saved?.deck === deck ? saved.state : undefined}
      masteryWordIds={words.map((word) => word.id)}
      completionExtra={
        <div className="mt-6 flex justify-center">
          <SharePackButton pack={pack} place="end_screen" label="Share this lesson" />
        </div>
      }
      nextStep={nextStep}
      onExit={() => router.push("/practice")}
      onAttempt={(_wordId, correct, question) => {
        for (const a of attemptsToRecord(question, correct, { dueReview: false })) {
          progressActions.recordAttempt(a.wordId, a.correct, a.opts);
        }
      }}
    />
  );
}
