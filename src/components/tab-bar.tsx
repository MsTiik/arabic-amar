"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookA, BookOpenText, Dumbbell, GraduationCap, Home } from "lucide-react";

import { cn } from "@/lib/cn";
import { navSectionOf, type NavSection } from "@/lib/nav";

// Grammar is reached from Lessons and the topbar's menu, so its pages (and the
// course levels) light up the Lessons tab.
const TABS: { href: string; label: string; icon: typeof Home; sections: NavSection[] }[] = [
  { href: "/", label: "Home", icon: Home, sections: ["home"] },
  { href: "/topics", label: "Lessons", icon: GraduationCap, sections: ["lessons", "grammar"] },
  { href: "/read", label: "Foundations", icon: BookOpenText, sections: ["foundations"] },
  { href: "/vocabulary", label: "Vocab", icon: BookA, sections: ["vocabulary"] },
  { href: "/practice", label: "Practice", icon: Dumbbell, sections: ["practice"] },
];

/** Thumb-friendly bottom navigation for the main sections, phones only. */
export function TabBar() {
  const section = navSectionOf(usePathname());
  const activeIndex = TABS.findIndex((tab) => section !== null && tab.sections.includes(section));

  return (
    <nav
      aria-label="Primary"
      // Mostly opaque: at 70% the page text scrolling underneath read
      // through the labels. The blur keeps a hint of depth.
      className="site-tabbar fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 md:hidden"
    >
      {/* Height comes from --tabbar-height (globals.css), which the page
          also uses to keep its last lines clear of this bar. */}
      <div className="relative grid h-[var(--tabbar-height)] grid-cols-5">
        {/* One line that slides to the tab you're on. */}
        <span
          aria-hidden
          className={cn(
            "absolute left-0 top-0 flex w-1/5 justify-center transition-[translate,opacity] duration-300 ease-out motion-reduce:transition-none",
            activeIndex < 0 && "opacity-0",
          )}
          style={{ translate: `${Math.max(0, activeIndex) * 100}% 0` }}
        >
          <span className="h-[3px] w-8 rounded-b-full bg-primary" />
        </span>
        {TABS.map((tab, index) => {
          const active = index === activeIndex;
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group flex flex-col items-center justify-center gap-1 text-xs transition-colors max-[359px]:tracking-tight focus-ring",
                active ? "font-semibold text-primary" : "font-medium text-muted-foreground",
              )}
            >
              <Icon
                className="h-[1.375rem] w-[1.375rem] transition-transform duration-150 group-active:scale-90"
                strokeWidth={active ? 2.25 : 1.75}
                aria-hidden
              />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
