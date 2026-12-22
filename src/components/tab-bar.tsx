"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BookA, BookOpenText, Dumbbell, GraduationCap, Home } from "lucide-react";

import { cn } from "@/lib/cn";

// Grammar is reached from Lessons and the topbar's menu, so its pages (and the
// course levels) light up the Lessons tab.
const TABS = [
  { href: "/", label: "Home", icon: Home, sections: [] },
  { href: "/topics", label: "Lessons", icon: GraduationCap, sections: ["/topics", "/levels", "/grammar"] },
  { href: "/read", label: "Foundations", icon: BookOpenText, sections: ["/read"] },
  { href: "/vocabulary", label: "Vocab", icon: BookA, sections: ["/vocabulary"] },
  { href: "/practice", label: "Practice", icon: Dumbbell, sections: ["/practice"] },
];

/** Thumb-friendly bottom navigation for the main sections, phones only. */
export function TabBar() {
  const pathname = usePathname();

  return (
    <nav
      aria-label="Primary"
      // Mostly opaque: at 70% the page text scrolling underneath read
      // through the labels. The blur keeps a hint of depth.
      className="site-tabbar fixed inset-x-0 bottom-0 z-30 border-t border-hairline bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 md:hidden"
    >
      {/* Height comes from --tabbar-height (globals.css), which the page
          also uses to keep its last lines clear of this bar. */}
      <div className="grid h-[var(--tabbar-height)] grid-cols-5">
        {TABS.map((tab) => {
          const active =
            tab.href === "/" ? pathname === "/" : tab.sections.some((section) => pathname.startsWith(section));
          const Icon = tab.icon;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "group relative flex flex-col items-center justify-center gap-0.5 text-xs font-medium max-[359px]:tracking-tight transition-colors focus-ring",
                active ? "text-foreground" : "text-muted-foreground",
              )}
            >
              <span
                className={cn(
                  "flex h-7 w-12 items-center justify-center rounded-[9px] transition-[background-color,transform] duration-150 group-active:scale-90",
                  active
                    ? "bg-card text-primary shadow-[0_0_0_1px_var(--hairline),var(--shadow-sm)]"
                    : "text-muted-foreground group-active:bg-muted",
                )}
              >
                <Icon className="h-5 w-5" aria-hidden />
              </span>
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
