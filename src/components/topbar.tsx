"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useId, useRef, useState } from "react";
import {
  ChevronRight,
  Ellipsis,
  Flame,
  Info,
  Moon,
  RefreshCw,
  ScrollText,
  Sun,
  Volume2,
  VolumeX,
} from "lucide-react";

import { liveStreak, useProgress } from "@/lib/progress";
import { useProgressSync } from "@/components/progress-sync-provider";
import { feedbackActions, useFeedbackPreference } from "@/lib/feedback";
import { navSectionOf, type NavSection } from "@/lib/nav";
import { themeActions, useThemePreference } from "@/lib/theme";
import { cn } from "@/lib/cn";

const NAV: { href: string; label: string; section: NavSection }[] = [
  { href: "/", label: "Home", section: "home" },
  { href: "/topics", label: "Lessons", section: "lessons" },
  { href: "/read", label: "Foundations", section: "foundations" },
  { href: "/vocabulary", label: "Vocabulary", section: "vocabulary" },
  { href: "/grammar", label: "Grammar", section: "grammar" },
  { href: "/practice", label: "Practice", section: "practice" },
];

/**
 * Hides the topbar while scrolling down and reveals it on scroll up, so
 * small screens keep the full viewport for content. Always shown near the
 * top of the page.
 */
function useHideOnScroll() {
  const [hidden, setHidden] = useState(false);
  const lastY = useRef(0);

  useEffect(() => {
    function onScroll() {
      const y = window.scrollY;
      // iOS rubber-band scrolling overshoots past the end of the page and
      // springs back; ignore that so the bar doesn't flicker at the bottom.
      const maxY = document.documentElement.scrollHeight - window.innerHeight;
      if (y > maxY) return;
      if (y < 80) {
        setHidden(false);
      } else if (Math.abs(y - lastY.current) > 8) {
        setHidden(y > lastY.current);
      }
      lastY.current = y;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  return hidden;
}

export function Topbar() {
  const hidden = useHideOnScroll();
  const pathname = usePathname();
  const section = navSectionOf(pathname);

  return (
    <header
      className={cn(
        "site-topbar sticky top-0 z-30 border-b border-hairline bg-background/85 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150 transition-transform duration-300 md:translate-y-0",
        // Stays while the keyboard is in it (a tapped button doesn't count).
        hidden && "not-has-[:focus-visible]:-translate-y-full",
      )}
    >
      <a
        href="#content"
        className="btn btn-primary btn-sm sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-2 focus:z-10"
      >
        Skip to the page
      </a>
      <div className="mx-auto flex h-14 w-full max-w-6xl items-center gap-3 px-4 lg:gap-6">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 whitespace-nowrap rounded-lg text-[17px] font-semibold tracking-[-0.02em] focus-ring md:shrink-0"
          aria-label="Arabic AMAR home"
        >
          <span
            className="brand-panel flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] font-arabic-display text-lg leading-none text-accent-gold"
            aria-hidden
          >
            ع
          </span>
          {/* The mark alone carries the brand where there's no room: the
              narrowest phones, and tablets, where the links share the row. */}
          <span className="truncate max-[359px]:sr-only md:max-lg:sr-only">
            Arabic <span className="text-primary">AMAR</span>
          </span>
        </Link>

        <nav aria-label="Primary" className="hidden h-full items-stretch md:flex">
          {NAV.map((item) => {
            const active = item.section === section;
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  // Links fill the bar's height, so there's no thin strip to aim for.
                  "nav-line relative flex items-center whitespace-nowrap px-2.5 text-sm font-medium transition-colors focus-ring lg:px-3",
                  active ? "text-foreground" : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <TodayMenu hidden={hidden} pathname={pathname} />
      </div>
    </header>
  );
}

/** Today's goal as a ring that fills up, with a tick once it's reached. */
function GoalRing({ ratio }: { ratio: number }) {
  const done = ratio >= 1;
  return (
    <svg viewBox="0 0 20 20" className="h-5 w-5 -rotate-90" aria-hidden>
      <circle cx="10" cy="10" r="8" fill="none" strokeWidth="2.5" className="stroke-track" />
      <circle
        cx="10"
        cy="10"
        r="8"
        fill="none"
        strokeWidth="2.5"
        strokeLinecap="round"
        pathLength={100}
        strokeDasharray={`${ratio * 100} 100`}
        className={cn(
          "transition-[stroke-dasharray] duration-500 motion-reduce:transition-none",
          done ? "stroke-success" : "stroke-primary",
          ratio === 0 && "opacity-0",
        )}
      />
      {done ? (
        <path
          d="M6.8 10.2l2.2 2.2 4.2-4.6"
          fill="none"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="origin-center rotate-90 stroke-success"
        />
      ) : null}
    </svg>
  );
}

/**
 * The one control on the right: streak and today's goal at a glance, and
 * everything that's changed rarely (sound, theme, sync, About) when opened.
 */
function TodayMenu({ hidden, pathname }: { hidden: boolean; pathname: string }) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const sounds = useFeedbackPreference();
  const themePref = useThemePreference();
  const progress = useProgress();
  const sync = useProgressSync();

  const goal = progress.daily.goalCards;
  const seen = progress.daily.today.cardsSeen;
  const left = Math.max(0, goal - seen);
  const streak = liveStreak(progress);
  const daysOff = progress.streak.freezesAvailable ?? 0;
  const streakText = streak > 0 ? `${streak} ${streak === 1 ? "day" : "days"} in a row` : "No streak yet";

  // Close when navigating or when the bar slides away on scroll. Adjusting
  // state while rendering (rather than in an effect) avoids a flash of the
  // stale open panel on the new page.
  const [closeKey, setCloseKey] = useState({ pathname, hidden });
  if (closeKey.pathname !== pathname || closeKey.hidden !== hidden) {
    setCloseKey({ pathname, hidden });
    if (open) setOpen(false);
  }

  useEffect(() => {
    if (!open) return;
    function closeIfOutside(event: Event) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      setOpen(false);
      buttonRef.current?.focus();
    }
    document.addEventListener("pointerdown", closeIfOutside);
    document.addEventListener("focusin", closeIfOutside);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", closeIfOutside);
      document.removeEventListener("focusin", closeIfOutside);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  // Only read the OS scheme once the panel is open (client-only), so the
  // server render never depends on it.
  const dark =
    open &&
    (themePref === "dark" ||
      (themePref === "system" &&
        window.matchMedia("(prefers-color-scheme: dark)").matches));
  const soundsOn = sounds === "on";

  return (
    <div ref={rootRef} className="relative ml-auto shrink-0">
      <button
        ref={buttonRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label={`${streakText}, ${seen} of ${goal} cards today. Progress and settings`}
        className={cn(
          "-mr-2 flex h-11 items-center gap-3 rounded-xl px-2 text-sm font-semibold tabular-nums transition-colors focus-ring",
          open ? "bg-muted" : "hover:bg-muted/70 active:bg-muted",
        )}
      >
        <span className={cn("flex items-center gap-1", streak === 0 && "text-muted-foreground")}>
          <Flame className={cn("h-[1.125rem] w-[1.125rem]", streak > 0 && "text-accent-gold")} aria-hidden />
          {streak}
        </span>
        <span className="flex items-center gap-1.5">
          <GoalRing ratio={Math.min(1, seen / Math.max(1, goal))} />
          <span>
            {seen}
            <span className="font-medium text-muted-foreground">/{goal}</span>
          </span>
        </span>
        <Ellipsis className="h-4 w-4 text-muted-foreground" aria-hidden />
      </button>

      {open ? (
        <div
          id={panelId}
          className="topbar-menu surface absolute -right-2 top-[calc(100%+0.375rem)] max-h-[calc(100dvh-5rem)] w-[min(19rem,calc(100vw-1rem))] overflow-y-auto p-1.5 text-sm"
        >
          <div className="px-3 pb-3 pt-2.5">
            <p className="text-base font-semibold">
              {left > 0 ? `${left} ${left === 1 ? "card" : "cards"} to go today` : "Today's goal is done"}
            </p>
            <p className="mt-0.5 text-muted-foreground">
              {streakText}
              {streak > 0 && daysOff > 0 ? `. You can miss ${daysOff === 1 ? "a day" : `${daysOff} days`} and keep it.` : "."}
            </p>
            {/* Not on the practice page, where it would lead nowhere. */}
            {pathname === "/practice" ? null : (
              <Link href="/practice" className="btn btn-primary btn-sm mt-3 w-full">
                {left > 0 ? "Practise now" : "Practise more"}
              </Link>
            )}
          </div>
          <div className="my-1 h-px bg-hairline" role="separator" />
          {/* Grammar has no tab of its own on phones: five is all that fits. */}
          <div className="md:hidden">
            <MenuLink href="/grammar" icon={ScrollText} label="Grammar" />
          </div>
          <MenuSwitch
            icon={soundsOn ? Volume2 : VolumeX}
            label="Answer sounds"
            on={soundsOn}
            onToggle={() => feedbackActions.toggle()}
          />
          <MenuSwitch
            icon={dark ? Moon : Sun}
            label="Dark mode"
            on={dark}
            onToggle={() => themeActions.toggle()}
          />
          <div className="my-1 h-px bg-hairline" role="separator" />
          {sync.configured ? (
            <MenuLink href="/sync" icon={RefreshCw} label="Sync progress">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  className={cn("h-2 w-2 rounded-full", sync.user ? "bg-success" : "bg-muted-foreground")}
                  aria-hidden
                />
                {sync.user ? (sync.status === "syncing" ? "Syncing" : "On") : "Off"}
              </span>
            </MenuLink>
          ) : null}
          <MenuLink href="/about" icon={Info} label="About Arabic AMAR" />
        </div>
      ) : null}
    </div>
  );
}

function MenuSwitch({
  icon: Icon,
  label,
  on,
  onToggle,
}: {
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  on: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onToggle}
      className="flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left font-medium transition-colors hover:bg-muted/60 active:bg-muted focus-ring"
    >
      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
      <span className="flex-1">{label}</span>
      <span
        className={cn(
          "relative h-6 w-10 shrink-0 rounded-full transition-colors",
          on ? "bg-primary" : "bg-muted ring-1 ring-inset ring-hairline-strong",
        )}
        aria-hidden
      >
        <span
          className={cn(
            "absolute top-0.5 h-5 w-5 rounded-full bg-white shadow-[0_1px_3px_rgb(0_0_0/0.25)] transition-transform",
            on ? "translate-x-[1.125rem]" : "translate-x-0.5",
          )}
        />
      </span>
    </button>
  );
}

function MenuLink({
  href,
  icon: Icon,
  label,
  children,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string; "aria-hidden"?: boolean }>;
  label: string;
  children?: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 font-medium transition-colors hover:bg-muted/60 active:bg-muted focus-ring"
    >
      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
      <span className="flex-1">{label}</span>
      {children}
      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
    </Link>
  );
}
