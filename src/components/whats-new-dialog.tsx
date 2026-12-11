"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { ArrowRight, Sparkles } from "lucide-react";

import { AppDialog } from "@/components/app-dialog";
import { trackEvent } from "@/lib/analytics";
import { getCurrentNameSetIndex, NAMES_OF_ALLAH_SET_COUNT } from "@/lib/names-of-allah";
import { useProgress } from "@/lib/progress";
import { markWhatsNewSeen, shouldShowWhatsNew, WHATS_NEW_ID } from "@/lib/whats-new";

const noopSubscribe = () => () => {};

/** False during server render and hydration, so saved progress is never misread as empty. */
function useClientReady(): boolean {
  return useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
}

/**
 * One-time pop-up telling returning learners about the Names of Allah sets.
 * Any way of closing it (button, X, Escape, clicking outside) counts as seen.
 */
export function WhatsNewDialog() {
  const ready = useClientReady();
  const pathname = usePathname();
  const progress = useProgress();
  const [closed, setClosed] = useState(false);
  const primaryRef = useRef<HTMLAnchorElement>(null);

  const open =
    ready &&
    !closed &&
    shouldShowWhatsNew({ progress, storage: window.localStorage, pathname: pathname ?? "/" });

  useEffect(() => {
    if (open) primaryRef.current?.focus();
  }, [open]);

  if (!open) return null;

  const close = (action: "try" | "dismiss") => {
    markWhatsNewSeen(window.localStorage);
    trackEvent("whats_new_closed", { id: WHATS_NEW_ID, action });
    setClosed(true);
  };

  const setIndex = getCurrentNameSetIndex(progress);
  const cta =
    setIndex === null
      ? "Review the names"
      : setIndex === 0
        ? "Start set 1"
        : `Continue · Set ${setIndex + 1} of ${NAMES_OF_ALLAH_SET_COUNT}`;

  return (
    <AppDialog
      open
      title="New: the Names of Allah in sets"
      description="The 99 names are now grouped into 11 short sets of 9."
      onClose={() => close("dismiss")}
    >
      <div className="flex items-start gap-3 rounded-[14px] border border-accent-gold/40 bg-accent-gold-soft px-4 py-3">
        <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-background-soft">
          <Sparkles className="h-4 w-4 text-accent-gold" aria-hidden />
        </span>
        <ul className="list-disc space-y-1 pl-4 text-sm text-foreground">
          <li>Each session introduces new names first, then quizzes you on them.</li>
          <li>It ends with a match round, and names you have met come back for review.</li>
          <li>Any progress you already have on the names is kept.</li>
        </ul>
      </div>
      <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <button
          type="button"
          onClick={() => close("dismiss")}
          className="btn border border-hairline bg-background-soft hover:bg-muted focus-ring"
        >
          Got it
        </button>
        <Link
          ref={primaryRef}
          href="/practice?deck=names-of-allah"
          onClick={() => close("try")}
          className="btn bg-primary text-primary-foreground focus-ring"
        >
          {cta}
          <ArrowRight className="h-4 w-4" aria-hidden />
        </Link>
      </div>
    </AppDialog>
  );
}
