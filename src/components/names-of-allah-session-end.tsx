"use client";

import { useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

import {
  getNamesPlan,
  namesPrimaryAction,
  namesSecondaryAction,
  type NamesAction,
  type NamesPlan,
  type NamesSessionMode,
} from "@/lib/names-of-allah";
import { useNamesPace } from "@/lib/names-pace";
import { useProgress } from "@/lib/progress";

/**
 * What to do next, on the end screen of a Names of Allah session. Re-checks
 * the plan with this session's answers included, so a set that just became
 * ready offers the next set straight away instead of "keep practising".
 */
export function NamesOfAllahSessionEnd({
  onStart,
}: {
  /** Start a new Names session in place (the URL may already point at this one). */
  onStart: (mode: NamesSessionMode) => void;
}) {
  const progress = useProgress();
  const pace = useNamesPace();
  // Decide once, when the end screen appears (after this session's attempts
  // were recorded); later progress changes must not swap the buttons.
  const [plan] = useState<NamesPlan>(() => getNamesPlan(progress, { pace }));

  const { primary } = plan;
  const setJustReady = primary.kind === "continue" && primary.setIndex > plan.activeSet;
  const main: NamesAction = setJustReady
    ? { ...namesPrimaryAction(primary), label: `Start Set ${primary.setIndex + 1}` }
    : namesPrimaryAction(primary);
  const second = namesSecondaryAction(plan.secondary);

  const heading = setJustReady
    ? `Set ${plan.activeSet + 1} is ready`
    : primary.kind === "keep"
      ? `Keep practising Set ${primary.setIndex + 1}`
      : primary.kind === "continue"
        ? "More names are waiting"
        : primary.kind === "review"
          ? "Some names are ready for review"
          : "Done for today";
  const detail = setJustReady
    ? "You know enough of these names to start the next set."
    : primary.kind === "keep"
      ? "A few more days with these names helps them stick. You can also move on."
      : primary.kind === "continue"
        ? `Next up: Set ${primary.setIndex + 1}.`
        : primary.kind === "review"
          ? "A short review of names you have already met."
          : "Come back tomorrow to review today's names.";

  return (
    <div className="mt-6 flex flex-col items-center gap-3 rounded-[14px] border border-accent-gold/40 bg-accent-gold-soft px-4 py-4 text-left sm:flex-row sm:justify-between">
      <div className="flex min-w-0 items-start gap-3 self-stretch sm:self-auto">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background-soft">
          <Sparkles className="h-4 w-4 text-accent-gold" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{heading}</p>
          <p className="text-xs text-muted-foreground">{detail}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap justify-center gap-2">
        {main.mode ? (
          <button
            type="button"
            onClick={() => onStart(main.mode!)}
            className="btn-chunky rounded-[14px] border border-hairline bg-background-soft px-4 py-2 text-sm font-semibold hover:bg-muted focus-ring"
          >
            {main.label}
            <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden />
          </button>
        ) : null}
        {second?.mode ? (
          <button
            type="button"
            onClick={() => onStart(second.mode!)}
            className="btn-chunky rounded-[14px] border border-hairline bg-background-soft/60 px-4 py-2 text-sm font-semibold text-muted-foreground hover:bg-muted hover:text-foreground focus-ring"
          >
            {second.label}
          </button>
        ) : null}
      </div>
    </div>
  );
}
