"use client";

import { useEffect, useState } from "react";
import { Check, Share2 } from "lucide-react";

import type { LessonPack } from "@/data/lesson-packs";
import { trackEvent, type AnalyticsEvents } from "@/lib/analytics";
import { lessonPackDescription, lessonPackShareUrl } from "@/lib/lesson-packs";

type Status = "idle" | "copied" | "failed";

/** Opens the phone's share sheet, or copies the link where there isn't one. */
export function SharePackButton({
  pack,
  place,
  label = "Share",
}: {
  pack: LessonPack;
  place: AnalyticsEvents["lesson_shared"]["place"];
  label?: string;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const url = lessonPackShareUrl(pack);

  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), 2500);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function share() {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: pack.title, text: lessonPackDescription(pack), url });
        trackEvent("lesson_shared", { lesson_id: pack.slug, place, method: "share_sheet" });
        return;
      } catch (error) {
        // Closing the share sheet is a choice, not a failure.
        if (error instanceof DOMException && error.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      trackEvent("lesson_shared", { lesson_id: pack.slug, place, method: "copy_link" });
      setStatus("copied");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="flex min-w-0 flex-col items-center gap-2">
      <button
        type="button"
        onClick={share}
        aria-label={`${label}: ${pack.title}`}
        className="btn-chunky inline-flex min-h-11 items-center gap-2 rounded-[14px] border border-hairline bg-background-soft px-4 py-2 text-sm font-semibold hover:bg-muted focus-ring"
      >
        {status === "copied" ? (
          <Check className="h-4 w-4" aria-hidden />
        ) : (
          <Share2 className="h-4 w-4" aria-hidden />
        )}
        {status === "copied" ? "Link copied" : label}
      </button>
      <p role="status" className={status === "failed" ? "max-w-full break-all text-xs" : "sr-only"}>
        {status === "failed" ? `Copy this link: ${url}` : status === "copied" ? "Link copied" : ""}
      </p>
    </div>
  );
}
