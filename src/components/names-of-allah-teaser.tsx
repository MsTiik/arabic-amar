"use client";

import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";

import {
  getNamesPlan,
  hasStartedNames,
  namesPlanSummary,
  namesPrimaryAction,
  summarizeNamesOfAllahProgress,
} from "@/lib/names-of-allah";
import { useNamesPace } from "@/lib/names-pace";
import { useProgress } from "@/lib/progress";

export function NamesOfAllahTeaser() {
  const progress = useProgress();
  const summary = summarizeNamesOfAllahProgress(progress);
  const started = hasStartedNames(progress);
  const pace = useNamesPace();
  const plan = getNamesPlan(progress, { pace });
  // Done for today: there is no session to open, so browsing is the main action.
  const primary = namesPrimaryAction(plan.primary);
  const primaryHref = primary.href;
  const nothingToPractise = primaryHref === null;

  return (
    <section className="brand-panel overflow-hidden rounded-[18px] p-5 shadow-[var(--shadow-md),inset_0_1px_0_oklch(1_0_0/8%)] sm:p-7">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="chip mb-3 !bg-white/10 !text-accent-gold !shadow-[inset_0_0_0_1px_oklch(1_0_0/15%)]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden />
            99 names · 11 sets
          </p>
          <p className="mb-1 text-2xl leading-[1.5] text-accent-gold">
            <span lang="ar" dir="rtl" className="font-arabic-display">
              الأسماء الحسنى
            </span>
          </p>
          <h2 className="font-display text-2xl font-semibold tracking-tight text-white">
            Names of Allah
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-white/75">
            Learn verified names with Arabic, click-to-reveal transliteration,
            meanings, short explanations, and Qur&apos;ān references.
          </p>
          <p className="mt-3 text-sm font-semibold text-accent-gold">
            {namesPlanSummary(plan, { started, pace })}
          </p>
        </div>
        <div className="shrink-0 rounded-[14px] bg-white/8 px-5 py-4 text-center text-white ring-1 ring-inset ring-white/12">
          <p className="text-3xl font-semibold tabular-nums">
            {summary.learned}
            <span className="text-white/50">/{summary.total}</span>
          </p>
          <p className="text-xs uppercase tracking-wider text-white/60">
            learned
          </p>
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {primaryHref ? (
          <Link
            href={primaryHref}
            className="btn cta-glow bg-primary text-primary-foreground focus-ring"
          >
            {started ? primary.label : "Start Set 1"}
            <ArrowRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : null}
        <Link
          href="/vocabulary/names-of-allah"
          className={
            nothingToPractise
              ? "btn cta-glow bg-primary text-primary-foreground focus-ring"
              : "btn bg-white/10 text-white ring-1 ring-inset ring-white/20 hover:bg-white/15 focus-ring"
          }
        >
          Browse the names
        </Link>
      </div>
    </section>
  );
}
