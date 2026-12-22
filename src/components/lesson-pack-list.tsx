import Link from "next/link";

import { ArabicText } from "@/components/arabic-text";
import { lessonPackHref, lessonPacksForTopic } from "@/lib/lesson-packs";

/** The short lessons made from a topic's words. Sharing one is offered when it is finished. */
export function LessonPackList({ topicSlug }: { topicSlug: string }) {
  const packs = lessonPacksForTopic(topicSlug);
  if (packs.length === 0) return null;
  return (
    <section aria-labelledby="short-lessons-heading" className="mb-5 sm:mb-6">
      <h2 id="short-lessons-heading" className="text-lg font-display">
        Start with a short lesson
      </h2>
      <p className="mt-0.5 text-sm text-muted-foreground">
        A few words at a time, about 3 minutes each.
      </p>
      <ul className="mt-3 grid gap-2 sm:grid-cols-3">
        {packs.map((pack) => (
          <li key={pack.slug}>
            <Link
              href={lessonPackHref(pack)}
              className="flex min-h-14 items-center gap-3 rounded-[14px] border border-hairline bg-card px-4 py-2 hover:bg-background-soft focus-ring"
            >
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{pack.title}</span>
                <span className="block text-xs text-muted-foreground">
                  {pack.wordIds.length} words
                </span>
              </span>
              <ArabicText className="shrink-0 text-xl text-foreground-soft">
                {pack.preview.arabic}
              </ArabicText>
              <span className="shrink-0 text-sm font-bold text-primary">Start →</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
