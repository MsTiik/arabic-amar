"use client";

import Link from "next/link";
import { useEffect, useState, type ReactNode } from "react";
import { ArrowRight, BookOpen, CheckCircle2, ChevronDown, Sparkles } from "lucide-react";

import { ArabicText } from "@/components/arabic-text";
import { MasteryDots } from "@/components/mastery-dots";
import { TranslitReveal } from "@/components/translit-reveal";
import type { NameOfAllah } from "@/data/names-of-allah";
import { cn } from "@/lib/cn";
import {
  getNamesPlan,
  getNameSetProgress,
  getNameState,
  hasStartedNames,
  isTrickyName,
  NAMES_OF_ALLAH_SET_COUNT,
  NAMES_PACE_CHOICES,
  nameOfAllahWordId,
  namesPrimaryAction,
  namesSecondaryAction,
  namesSessionHref,
  setIndexForNameId,
  summarizeNamesOfAllahProgress,
  type NameSetProgress,
} from "@/lib/names-of-allah";
import { setNamesPace, useNamesPace } from "@/lib/names-pace";
import { useProgress } from "@/lib/progress";
import type { Mastery, UserProgress } from "@/lib/types";

type NameTag = "learning" | "tricky" | null;

/** "tricky" wins over "learning"; learned (graduated) and new names get no tag. */
function nameTag(progress: UserProgress, name: NameOfAllah): NameTag {
  const wordId = nameOfAllahWordId(name);
  if (isTrickyName(progress, wordId)) return "tricky";
  const state = getNameState(progress, wordId);
  return state === "learning" || state === "solid" ? "learning" : null;
}

export function NamesOfAllahClient() {
  const progress = useProgress();
  const summary = summarizeNamesOfAllahProgress(progress);
  const sets = getNameSetProgress(progress);
  const started = hasStartedNames(progress);
  const pace = useNamesPace();
  const plan = getNamesPlan(progress, { pace });
  const currentSet = plan.activeSet;

  // null = follow the learner's current set (it changes once stored progress
  // loads after hydration); a Set once the learner opens/closes one.
  const [openSets, setOpenSets] = useState<Set<number> | null>(null);
  const [expandedNames, setExpandedNames] = useState<Set<string>>(() => new Set());
  const [scrollTarget, setScrollTarget] = useState<string | null>(null);
  const defaultOpen = currentSet;
  const isSetOpen = (index: number) =>
    openSets ? openSets.has(index) : index === defaultOpen;

  function toggleSet(index: number) {
    setOpenSets((current) => {
      const next = new Set(current ?? [defaultOpen]);
      if (next.has(index)) next.delete(index);
      else next.add(index);
      return next;
    });
  }

  function toggleName(id: string) {
    setExpandedNames((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  // `#<name-id>` deep links (e.g. from verb families): open that name's set,
  // expand the name and scroll to it.
  useEffect(() => {
    function openFromHash() {
      const id = decodeURIComponent(window.location.hash.slice(1));
      const index = id ? setIndexForNameId(id) : -1;
      if (index < 0) return;
      setOpenSets((current) => new Set([...(current ?? []), index]));
      setExpandedNames((current) => new Set([...current, id]));
      setScrollTarget(id);
    }
    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  useEffect(() => {
    if (!scrollTarget) return;
    document.getElementById(scrollTarget)?.scrollIntoView({ block: "center" });
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setScrollTarget(null);
  }, [scrollTarget]);

  const primaryAction = {
    ...namesPrimaryAction(plan.primary),
    ...(started ? {} : { label: `Start Set 1 of ${NAMES_OF_ALLAH_SET_COUNT}` }),
  };
  const secondaryAction = namesSecondaryAction(plan.secondary);

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-8 sm:py-10">
      <header className="brand-panel overflow-hidden rounded-[18px] p-5 shadow-[var(--shadow-md),inset_0_1px_0_oklch(1_0_0/8%)] sm:p-7">
        <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
          <div className="min-w-0">
            <p className="chip mb-3 !bg-white/10 !text-accent-gold !shadow-[inset_0_0_0_1px_oklch(1_0_0/15%)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden />
              Full 99-name collection
            </p>
            <p className="mb-1 text-2xl leading-[1.5] text-accent-gold">
              <span lang="ar" dir="rtl" className="font-arabic-display">
                الأسماء الحسنى
              </span>
            </p>
            <h1 className="page-title text-white">
              Names of Allah
            </h1>
            <p className="mt-2 max-w-2xl text-sm text-white/75 sm:text-base">
              Study the traditional Asmā&apos; al-Ḥusnā 99-name list, with
              Qur&apos;ān references where the name or closely related attribute
              wording appears. The names are grouped into 11 numbered sets, in
              list order. Each name includes Arabic, a pronunciation reveal, a
              concise meaning, a longer explanation, and sources.
            </p>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-white/60">
              The hadith that Allah has ninety-nine names is authentic (
              <HadithLink href="https://sunnah.com/bukhari:2736">Bukhārī 2736</HadithLink>,{" "}
              <HadithLink href="https://sunnah.com/muslim:2677">Muslim 2677</HadithLink>). The
              list and order used here come from{" "}
              <HadithLink href="https://sunnah.com/tirmidhi:3507">Tirmidhī 3507</HadithLink>,
              which many hadith scholars judge to be a narrator&apos;s addition; Allah&apos;s
              names are not limited to these.
            </p>
            <p className="mt-2 max-w-2xl text-xs leading-5 text-white/60">
              Which 99: this list counts{" "}
              <span lang="ar" dir="rtl" className="font-arabic">
                اللَّه
              </span>{" "}
              (Allāh) as the first name and does not list{" "}
              <span lang="ar" dir="rtl" className="font-arabic">
                الْأَحَد
              </span>{" "}
              (al-Aḥad) separately from al-Wāḥid. Other well-known lists, including
              some printings of the same narration, count al-Aḥad instead of
              Allāh. Both are traditional; neither changes the meaning of the
              names.
            </p>
          </div>
          <div className="grid min-w-64 grid-cols-2 gap-2">
            <ProgressStat label="Learned" value={`${summary.learned}/${summary.total}`} variant="midnight" />
            <ProgressStat label="Learning" value={String(summary.learning)} variant="midnight" />
            <ProgressStat label="Tricky" value={String(summary.tricky)} variant="midnight" />
            <ProgressStat label="New" value={String(summary.new)} variant="midnight" />
          </div>
        </div>
        <div className="mt-5 flex flex-wrap items-center gap-2">
          {primaryAction.href ? (
            <Link
              href={primaryAction.href}
              className="btn cta-glow bg-primary text-primary-foreground focus-ring"
            >
              {primaryAction.label}
              <ArrowRight className="h-4 w-4" aria-hidden />
            </Link>
          ) : (
            <p className="flex items-center gap-2 py-2 pr-2 text-sm font-semibold text-white/90">
              <CheckCircle2 className="h-4 w-4 text-accent-gold" aria-hidden />
              {summary.new > 0
                ? "Done for today · come back tomorrow"
                : summary.learned === summary.total
                  ? `All ${summary.total} names learned · reviews come back when due`
                  : "Every name introduced · reviews come back when due"}
            </p>
          )}
          {secondaryAction?.href ? (
            <Link href={secondaryAction.href} className={HEADER_SECONDARY_BUTTON}>
              {secondaryAction.label}
            </Link>
          ) : null}
          {plan.trickyCount >= 1 ? (
            <Link href={namesSessionHref("tricky")} className={HEADER_SECONDARY_BUTTON}>
              Practise tricky names ({plan.trickyCount})
            </Link>
          ) : null}
          <Link href="/vocabulary" className={HEADER_SECONDARY_BUTTON}>
            Back to vocabulary
          </Link>
        </div>
        <PacePicker pace={pace} />
      </header>

      <section aria-labelledby="names-sets-heading">
        <div className="mb-4 flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-primary" aria-hidden />
          <h2 id="names-sets-heading" className="section-title">
            99 names of Allah in 11 sets
          </h2>
        </div>
        <div className="space-y-3">
          {sets.map((set) => (
            <NameSetSection
              key={set.index}
              set={set}
              isCurrent={set.index === currentSet}
              open={isSetOpen(set.index)}
              onToggle={() => toggleSet(set.index)}
              expandedNames={expandedNames}
              onToggleName={toggleName}
              masteryFor={(name) => progress.words[nameOfAllahWordId(name)]?.mastery ?? 0}
              tagFor={(name) => nameTag(progress, name)}
            />
          ))}
        </div>
      </section>
    </div>
  );
}

function NameSetSection({
  set,
  isCurrent,
  open,
  onToggle,
  expandedNames,
  onToggleName,
  masteryFor,
  tagFor,
}: {
  set: NameSetProgress;
  isCurrent: boolean;
  open: boolean;
  onToggle: () => void;
  expandedNames: Set<string>;
  onToggleName: (id: string) => void;
  masteryFor: (name: NameOfAllah) => Mastery;
  tagFor: (name: NameOfAllah) => NameTag;
}) {
  const panelId = `names-set-${set.number}`;
  const first = set.names[0];
  const last = set.names[set.names.length - 1];
  return (
    <section className="surface overflow-hidden">
      <div className="flex flex-wrap items-center gap-3 p-4 sm:p-5">
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          aria-controls={panelId}
          className="flex w-full min-w-0 items-center gap-3 rounded-[10px] text-left focus-ring sm:w-auto sm:flex-1"
        >
          <ChevronDown
            className={cn(
              "h-5 w-5 shrink-0 text-muted-foreground transition-transform",
              open && "rotate-180",
            )}
            aria-hidden
          />
          <span className="min-w-0">
            <span className="flex flex-wrap items-center gap-2">
              <span className="text-base font-semibold tracking-tight">
                Set {set.number}
              </span>
              {isCurrent ? (
                <span className="chip bg-accent-gold-soft px-2 py-0.5 text-xs font-bold text-foreground">
                  Current
                </span>
              ) : null}
            </span>
            <span className="block text-sm text-muted-foreground" lang="ar-Latn">
              {first.transliteration} – {last.transliteration}
            </span>
          </span>
          <span className="ml-auto shrink-0 text-right text-xs tabular-nums text-muted-foreground">
            learned {set.learned} · learning {set.learning} · new {set.unstarted}
          </span>
        </button>
        <Link
          href={`/practice?deck=names-of-allah&set=${set.number}`}
          className="btn-chunky w-full shrink-0 rounded-[14px] border border-hairline bg-background-soft px-3 py-1.5 text-center text-sm font-semibold hover:bg-muted focus-ring sm:w-auto"
        >
          Practise this set
        </Link>
      </div>
      <div
        id={panelId}
        hidden={!open}
        className="grid grid-cols-1 gap-2 border-t border-hairline p-3 sm:grid-cols-2 sm:p-4 xl:grid-cols-3"
      >
        {set.names.map((name) => (
          <NameRow
            key={name.id}
            name={name}
            mastery={masteryFor(name)}
            tag={tagFor(name)}
            expanded={expandedNames.has(name.id)}
            onToggle={() => onToggleName(name.id)}
          />
        ))}
      </div>
    </section>
  );
}

function NameRow({
  name,
  mastery,
  tag,
  expanded,
  onToggle,
}: {
  name: NameOfAllah;
  mastery: Mastery;
  tag: NameTag;
  expanded: boolean;
  onToggle: () => void;
}) {
  const detailId = `${name.id}-detail`;
  return (
    <article
      id={name.id}
      className={cn(
        "scroll-mt-24 rounded-[12px] border border-hairline bg-background-soft p-3",
        expanded && "border-primary/40",
      )}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={detailId}
        className="flex w-full items-center justify-between gap-3 rounded-[8px] text-left focus-ring"
      >
        <span className="min-w-0">
          <span className="block text-sm font-semibold leading-snug">
            {name.shortMeaning}
            {tag ? (
              <span
                className={cn(
                  "chip ml-2 px-2 py-0.5 align-middle text-xs font-bold",
                  tag === "tricky" ? "bg-danger-soft text-danger" : "bg-accent-gold-soft text-foreground",
                )}
              >
                {tag}
              </span>
            ) : null}
          </span>
          <span className="text-xs text-muted-foreground">
            {expanded ? "Hide explanation" : "Show explanation"}
          </span>
        </span>
        <ArabicText variant="display" className="shrink-0 text-3xl">
          {name.arabic}
        </ArabicText>
      </button>
      <div className="mt-2 flex items-center justify-between gap-3">
        <TranslitReveal text={name.transliteration} variant="inline" className="mx-0" />
        <MasteryDots mastery={mastery} />
      </div>
      <div id={detailId} hidden={!expanded} className="mt-3 space-y-3">
        <p className="text-sm leading-6 text-foreground-soft">{name.explanation}</p>
        <div className="flex flex-wrap gap-2">
          {name.sources.map((source) => (
            <a
              key={`${name.id}-${source.reference}`}
              href={source.url}
              target="_blank"
              rel="noreferrer"
              className="chip text-muted-foreground hover:text-foreground focus-ring"
            >
              {source.reference}
            </a>
          ))}
        </div>
      </div>
    </article>
  );
}

function ProgressStat({
  label,
  value,
  variant = "default",
}: {
  label: string;
  value: string;
  variant?: "default" | "midnight";
}) {
  const midnight = variant === "midnight";
  return (
    <div
      className={
        midnight
          ? "rounded-[12px] bg-white/8 px-4 py-3 text-white ring-1 ring-inset ring-white/12"
          : "surface px-4 py-3"
      }
    >
      <p className="text-2xl font-semibold tabular-nums">{value}</p>
      <p
        className={`text-xs uppercase tracking-wider ${
          midnight ? "text-white/60" : "text-muted-foreground"
        }`}
      >
        {label}
      </p>
    </div>
  );
}

const HEADER_SECONDARY_BUTTON =
  "btn bg-white/10 text-white ring-1 ring-inset ring-white/20 hover:bg-white/15 focus-ring";

function HadithLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="font-semibold text-white underline underline-offset-2"
    >
      {children}
    </a>
  );
}

/**
 * "New names per day: [3 (recommended)] [5] [9]", saved on this device on
 * click. The pill buttons are spaced with gap (no "·" text), so a wrap on a
 * narrow phone never leaves a dangling separator.
 */
function PacePicker({ pace }: { pace: number }) {
  return (
    <div
      role="group"
      aria-label="New names per day"
      className="mt-4 flex flex-wrap items-center gap-2 text-sm text-white/75"
    >
      <span className="w-full sm:w-auto">New names per day:</span>
      {NAMES_PACE_CHOICES.map((choice) => (
        <button
          key={choice}
          type="button"
          aria-pressed={pace === choice}
          onClick={() => setNamesPace(choice)}
          className={cn(
            "tap-target min-w-9 rounded-[10px] px-2.5 py-1 font-semibold ring-1 ring-inset focus-ring",
            pace === choice
              ? "bg-white/20 text-white ring-2 ring-accent-gold"
              : "bg-white/10 text-white ring-white/20 hover:bg-white/15",
          )}
        >
          {choice}
          {choice === 3 ? " (recommended)" : ""}
        </button>
      ))}
    </div>
  );
}
