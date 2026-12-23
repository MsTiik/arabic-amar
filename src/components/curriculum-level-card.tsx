"use client";

import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { ArabicText } from "@/components/arabic-text";
import type { CurriculumLevel } from "@/data/curriculum";
import { cn } from "@/lib/cn";
import { summarizeMastery, topicProgressFraction, useProgress } from "@/lib/progress";

interface Props {
  level: CurriculumLevel;
  /** Every word that counts toward this level (see getCourseStats). */
  wordIds: readonly string[];
  className?: string;
}

/** Arabic-Indic numeral shown in each level card's badge tile. */
const LEVEL_NUMERAL: Record<string, string> = {
  "level-1": "١",
  "level-2": "٢",
};

export function CurriculumLevelCard({ level, wordIds, className }: Props) {
  const progress = useProgress();
  const ids = [...wordIds];
  // Level 2 counts only the words Level 1 doesn't have, so the two add up.
  const wordsLabel = level.units ? "new words" : "words";
  const fraction = topicProgressFraction(progress, ids);
  const summary = summarizeMastery(progress, ids);
  const inProgress = level.status === "in-progress";

  return (
    <Link
      href={`/levels/${level.slug}`}
      className={cn(
        "surface group flex flex-col p-5 hover-lift focus-ring",
        className,
      )}
    >
      <div className="flex items-center gap-3.5">
        <span
          className={cn(
            "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl",
            level.slug === "level-1"
              ? "bg-primary-soft text-primary"
              : "bg-accent-gold-soft text-accent-amber dark:text-accent-gold",
          )}
        >
          <span className="font-arabic-display text-2xl leading-none" aria-hidden>
            {LEVEL_NUMERAL[level.slug] ?? "١"}
          </span>
        </span>
        <div className="min-w-0 flex-1 leading-tight">
          <div className="flex flex-wrap items-baseline justify-between gap-x-3">
            <h3 className="text-lg font-bold tracking-[-0.015em]">{level.title}</h3>
            <ArabicText className="text-lg !leading-none text-foreground-soft">{level.titleArabic}</ArabicText>
          </div>
          <p className="mt-0.5 text-sm text-muted-foreground">
            {inProgress ? "New topics being added" : level.stage}
          </p>
        </div>
      </div>
      <p className="mt-3.5 text-[0.9375rem] leading-relaxed text-foreground-soft">
        {level.description}
      </p>
      <div className="mt-auto pt-4">
        {fraction > 0 ? (
          <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-track" aria-hidden>
            <div
              className="h-full min-w-1.5 rounded-full bg-primary"
              style={{ width: `${fraction * 100}%` }}
            />
          </div>
        ) : null}
        <div className="flex items-center justify-between gap-3 text-sm text-muted-foreground">
          <span>
            {level.units?.length ?? level.topicSlugs.length} {level.units ? "topics" : "lessons"}
            {summary.mastered > 0
              ? `, ${summary.mastered} of ${summary.total} ${wordsLabel} mastered`
              : summary.started > 0
                ? `, ${summary.started} of ${summary.total} ${wordsLabel} started`
                : summary.total > 0
                  ? `, ${summary.total} ${wordsLabel}`
                  : ""}
          </span>
          <ChevronRight
            className="h-4 w-4 shrink-0 text-primary transition-transform group-hover:translate-x-0.5"
            aria-hidden
          />
        </div>
      </div>
    </Link>
  );
}
