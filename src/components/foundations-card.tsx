import Link from "next/link";
import { ChevronRight } from "lucide-react";

import { cn } from "@/lib/cn";

/** Card linking to the Foundations reading course (/read). Shown alongside
 *  lesson cards on the Home and Lessons pages. */
export function FoundationsCard({ className }: { className?: string }) {
  return (
    <Link
      href="/read"
      className={cn(
        "surface group flex flex-col p-5 hover-lift focus-ring",
        className,
      )}
    >
      <div className="flex items-center gap-3.5">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-accent-aqua-soft text-primary">
          <span className="font-arabic-display text-2xl leading-none" aria-hidden>
            ب
          </span>
        </span>
        <div className="min-w-0 leading-tight">
          <h3 className="text-lg font-bold tracking-[-0.015em]">Foundations</h3>
          <p className="mt-0.5 text-sm text-muted-foreground">Learn to read</p>
        </div>
      </div>
      <p className="mt-3.5 text-[0.9375rem] leading-relaxed text-foreground-soft">
        Build your reading skills, then explore Al-Fātiḥah and short surahs word by word.
      </p>
      <span className="mt-auto flex items-center justify-between gap-3 pt-4 text-sm font-semibold text-primary">
        Start reading
        <ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
      </span>
    </Link>
  );
}
