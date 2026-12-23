"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

import { deviceStorage } from "@/lib/device-storage";
import {
  getNamesNudge,
  markNamesNudgeShown,
  namesSessionHref,
  NAMES_OF_ALLAH_SET_COUNT,
  shouldShowNamesNudge,
  type NamesNudge,
} from "@/lib/names-of-allah";
import { useNamesPace } from "@/lib/names-pace";
import { localDateIso, useProgress } from "@/lib/progress";

/**
 * One quiet card on the main session's end screen, for learners who have
 * already started the Names of Allah. Shown at most once a day per device.
 */
export function NamesOfAllahNudge() {
  const progress = useProgress();
  const pace = useNamesPace();
  // Decide once, when the end screen appears: marking it shown below must
  // not make it vanish while the learner is looking at it.
  const [nudge] = useState<NamesNudge | null>(() => {
    if (typeof window === "undefined") return null;
    const result = getNamesNudge(progress, { pace });
    if (!result) return null;
    return shouldShowNamesNudge(deviceStorage(), localDateIso()) ? result : null;
  });

  useEffect(() => {
    if (nudge) markNamesNudgeShown(deviceStorage(), localDateIso());
  }, [nudge]);

  if (!nudge) return null;

  const heading =
    nudge.kind === "review"
      ? `${nudge.count} ${nudge.count === 1 ? "name" : "names"} to review · about 2 min`
      : nudge.kind === "keep"
        ? `Keep practising Set ${nudge.setNumber}`
        : `Continue · Set ${nudge.setNumber} of ${NAMES_OF_ALLAH_SET_COUNT}`;
  const detail =
    nudge.kind === "review"
      ? "A short review of names you have already met."
      : nudge.kind === "keep"
        ? "A few more days with these names before the next set."
        : `${nudge.newCount} ${nudge.newCount === 1 ? "name" : "names"} left to meet in this set.`;
  const href = namesSessionHref(nudge.kind === "keep" ? "keep" : undefined);

  return (
    <div className="mt-6 flex flex-col items-center gap-3 rounded-[14px] border border-accent-gold/40 bg-accent-gold-soft px-4 py-4 text-left sm:flex-row sm:justify-between">
      <div className="flex min-w-0 items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background-soft">
          <Sparkles className="h-4 w-4 text-accent-gold" aria-hidden />
        </span>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-foreground">{heading}</p>
          <p className="text-xs text-muted-foreground">{detail}</p>
        </div>
      </div>
      <Link
        href={href}
        className="btn-chunky shrink-0 rounded-[14px] border border-hairline bg-background-soft px-4 py-2 text-sm font-semibold hover:bg-muted focus-ring"
      >
        Continue
        <ArrowRight className="ml-1 inline h-3.5 w-3.5" aria-hidden />
      </Link>
    </div>
  );
}
