"use client";

import { useCallback, useDeferredValue, useEffect, useMemo, useState } from "react";
import { ChevronDown, Search, X } from "lucide-react";

import { ArabicText } from "@/components/arabic-text";
import { VocabCard } from "@/components/vocab-card";
import { cn } from "@/lib/cn";
import type { VocabEntry } from "@/lib/types";
import { loadBankWords } from "@/lib/vocab-bank-data";
import { vocabCardSpansTwoCols } from "@/lib/vocab-card-layout";
import { createVocabSearch, rankVocabMatches } from "@/lib/vocab-search";

const GROUPS = ["Level 1", "Level 2", "More"] as const;

export interface BankTopic {
  slug: string;
  name: string;
  nameArabic?: string;
  count: number;
  group: (typeof GROUPS)[number];
}

interface Props {
  topics: BankTopic[];
  hasExtras: boolean;
}

type GenderFilter = "" | "M" | "F" | "Both";

/** Cards shown before "Show more", so no list turns into endless scrolling. */
const PAGE_SIZE = 24;

/**
 * Search first, then a list of lessons that open in place. The page itself
 * holds only the lesson names; the words are downloaded right after it opens.
 */
export function VocabBankClient({ topics, hasExtras }: Props) {
  const [words, setWords] = useState<VocabEntry[] | null>(null);
  const [failed, setFailed] = useState(false);
  const [query, setQuery] = useState("");
  const [topicSlug, setTopicSlug] = useState("");
  const [gender, setGender] = useState<GenderFilter>("");
  const [extraOnly, setExtraOnly] = useState(false);
  const [open, setOpen] = useState<ReadonlySet<string>>(() => new Set());
  const deferred = useDeferredValue(query.trim());

  const load = useCallback(() => {
    loadBankWords().then(setWords, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const filtering = Boolean(deferred || topicSlug || gender || extraOnly);
  const results = useMemo(() => {
    if (!words || !filtering) return [];
    const matches = createVocabSearch(words, deferred);
    const found = words.filter(
      (entry) =>
        (!topicSlug || entry.topicSlugs.includes(topicSlug)) &&
        (!gender || entry.gender === gender) &&
        (!extraOnly || entry.isExtra) &&
        matches(entry),
    );
    return rankVocabMatches(found, deferred);
  }, [words, filtering, deferred, topicSlug, gender, extraOnly]);

  function clearAll() {
    setQuery("");
    setTopicSlug("");
    setGender("");
    setExtraOnly(false);
  }

  const status = failed ? (
    <div className="tile p-4 text-sm" role="alert">
      <p>The words didn&apos;t load. Check your connection and try again.</p>
      <button
        type="button"
        className="btn btn-secondary btn-sm mt-3"
        onClick={() => {
          setFailed(false);
          load();
        }}
      >
        Try again
      </button>
    </div>
  ) : (
    <p className="tile p-4 text-sm text-muted-foreground" role="status">
      Loading the words…
    </p>
  );

  return (
    <div className="space-y-6">
      <div className="card-flat p-3 sm:p-5">
        <label className="flex min-h-12 items-center gap-3 rounded-[12px] border border-border bg-card px-4 focus-within:border-primary">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            type="text"
            enterKeyHint="search"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="none"
            spellCheck={false}
            placeholder="هذا, hadha or this"
            className="h-12 w-full min-w-0 bg-transparent text-base outline-none placeholder:text-muted-foreground"
            aria-label="Search in Arabic, transliteration or English"
          />
          {query ? (
            <button
              type="button"
              className="tap-target flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-ring"
              onClick={() => setQuery("")}
              aria-label="Clear search"
            >
              <X className="h-4 w-4" aria-hidden />
            </button>
          ) : null}
        </label>
        <p className="mt-2 px-1 text-xs text-muted-foreground">
          Search in Arabic, transliteration or English. Vowel marks are optional.
        </p>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Select label="Lesson" value={topicSlug} onChange={setTopicSlug} className="min-w-0 flex-1 sm:flex-none">
            <option value="">All lessons</option>
            {GROUPS.map((group) => (
              <optgroup key={group} label={group}>
                {topics
                  .filter((topic) => topic.group === group)
                  .map((topic) => (
                    <option key={topic.slug} value={topic.slug}>
                      {topic.name}
                    </option>
                  ))}
              </optgroup>
            ))}
          </Select>
          <Select label="Gender" value={gender} onChange={(value) => setGender(value as GenderFilter)}>
            <option value="">Any gender</option>
            <option value="M">Masculine</option>
            <option value="F">Feminine</option>
            <option value="Both">Both</option>
          </Select>
          {hasExtras ? (
            <button
              type="button"
              onClick={() => setExtraOnly((on) => !on)}
              aria-pressed={extraOnly}
              className={cn(
                "min-h-11 rounded-[10px] border px-3 text-sm font-medium focus-ring",
                extraOnly
                  ? "border-accent-gold bg-accent-gold-soft text-foreground"
                  : "border-border bg-background-soft text-muted-foreground hover:text-foreground",
              )}
            >
              Extras only
            </button>
          ) : null}
        </div>
      </div>

      {filtering ? (
        <section aria-label="Search results">
          <div className="mb-3 flex items-center justify-between gap-3">
            <p className="text-sm font-medium tabular-nums" role="status">
              {words ? `${results.length.toLocaleString("en")} ${results.length === 1 ? "result" : "results"}` : ""}
            </p>
            <button type="button" onClick={clearAll} className="btn btn-ghost btn-sm text-primary focus-ring">
              Show all lessons
            </button>
          </div>
          {!words ? (
            status
          ) : results.length === 0 ? (
            <div className="card-raised rounded-2xl p-8 text-center">
              <p className="text-base text-foreground">No words match.</p>
              <p className="mt-1 text-sm text-muted-foreground">
                Try fewer letters, another spelling, or remove a filter.
              </p>
            </div>
          ) : (
            <WordGrid key={`${deferred}|${topicSlug}|${gender}|${extraOnly}`} entries={results} />
          )}
        </section>
      ) : (
        GROUPS.filter((group) => group !== "More").map((group) => (
          <section key={group} aria-labelledby={`bank-${group}`}>
            <h2 id={`bank-${group}`} className="section-label mb-2">
              {group}
            </h2>
            <ul className="surface divide-y divide-hairline overflow-hidden">
              {topics
                .filter((topic) => topic.group === group)
                .map((topic) => {
                  const isOpen = open.has(topic.slug);
                  const panelId = `bank-words-${topic.slug}`;
                  return (
                    <li key={topic.slug}>
                      <h3>
                        <button
                          type="button"
                          aria-expanded={isOpen}
                          aria-controls={panelId}
                          onClick={() =>
                            setOpen((current) => {
                              const next = new Set(current);
                              if (!next.delete(topic.slug)) next.add(topic.slug);
                              return next;
                            })
                          }
                          className="flex min-h-13 w-full items-center gap-3 px-4 py-2 text-left hover:bg-background-soft focus-ring"
                        >
                          <span className="min-w-0 flex-1 text-base font-medium leading-snug">
                            {topic.name}
                            {topic.nameArabic ? (
                              <ArabicText variant="inline" className="ml-2 text-lg leading-normal text-foreground-soft">
                                {topic.nameArabic}
                              </ArabicText>
                            ) : null}
                          </span>
                          <span className="text-sm tabular-nums text-muted-foreground">
                            {topic.count}
                            <span className="sr-only"> entries</span>
                          </span>
                          <ChevronDown
                            className={cn(
                              "h-4 w-4 shrink-0 text-muted-foreground transition-transform",
                              isOpen && "rotate-180",
                            )}
                            aria-hidden
                          />
                        </button>
                      </h3>
                      <div id={panelId} hidden={!isOpen} className="bg-background-soft p-3 sm:p-4">
                        {!isOpen ? null : words ? (
                          <WordGrid entries={words.filter((entry) => entry.topicSlugs.includes(topic.slug))} />
                        ) : (
                          status
                        )}
                      </div>
                    </li>
                  );
                })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}

function WordGrid({ entries }: { entries: VocabEntry[] }) {
  const [shown, setShown] = useState(PAGE_SIZE);
  const left = entries.length - shown;
  return (
    <>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
        {entries.slice(0, shown).map((entry) => (
          <VocabCard
            key={entry.id}
            entry={entry}
            size="md"
            className={vocabCardSpansTwoCols(entry) ? "sm:col-span-2" : undefined}
          />
        ))}
      </div>
      {left > 0 ? (
        <div className="mt-4 text-center">
          <button
            type="button"
            onClick={() => setShown((count) => count + PAGE_SIZE)}
            className="btn btn-secondary focus-ring"
          >
            Show {Math.min(PAGE_SIZE, left)} more
            <span className="font-normal text-muted-foreground">of {left} left</span>
          </button>
        </div>
      ) : null}
    </>
  );
}

function Select({
  label,
  value,
  onChange,
  className,
  children,
}: {
  label: string;
  value: string;
  onChange: (next: string) => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className={cn(
        "h-11 rounded-[10px] border border-border bg-background-soft px-3 text-sm font-medium text-foreground focus-ring",
        className,
      )}
    >
      {children}
    </select>
  );
}
