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
  Snowflake,
  Sun,
  Target,
  Volume2,
  VolumeX,
} from "lucide-react";

import { liveStreak, useProgress } from "@/lib/progress";
import { useProgressSync } from "@/components/progress-sync-provider";
import { FeedbackToggle } from "@/components/feedback-toggle";
import { ThemeToggle } from "@/components/theme-toggle";
import { feedbackActions, useFeedbackPreference } from "@/lib/feedback";
import { themeActions, useThemePreference } from "@/lib/theme";
import { cn } from "@/lib/cn";

const NAV = [
  { href: "/", label: "Home" },
  { href: "/topics", label: "Lessons" },
  { href: "/read", label: "Foundations" },
  { href: "/vocabulary", label: "Vocabulary" },
  { href: "/grammar", label: "Grammar" },
  { href: "/practice", label: "Practice" },
];

const ABOUT = { href: "/about", label: "About" };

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
  const progress = useProgress();
  const sync = useProgressSync();
  const pathname = usePathname();
  const goal = progress.daily.goalCards;
  const seen = progress.daily.today.cardsSeen;
  const goalRatio = Math.min(1, seen / Math.max(1, goal));
  const streak = liveStreak(progress);
  const streakActive = streak > 0;
  const freezesAvailable = progress.streak.freezesAvailable ?? 0;

  return (
    <header
      className={cn(
        "site-topbar sticky top-0 z-30 border-b border-hairline bg-background/80 pt-[env(safe-area-inset-top)] backdrop-blur-xl backdrop-saturate-150 transition-transform duration-300 supports-[backdrop-filter]:bg-background/65 md:translate-y-0",
        hidden && "-translate-y-full",
      )}
    >
      <div className="mx-auto flex w-full max-w-6xl items-center gap-2 px-4 py-2.5 md:flex-wrap md:gap-x-4 md:py-3 xl:flex-nowrap">
        <Link
          href="/"
          className="flex min-w-0 items-center gap-2.5 whitespace-nowrap text-[17px] font-semibold tracking-[-0.02em] focus-ring rounded-lg md:shrink-0"
          aria-label="Arabic AMAR home"
        >
          <span
            className="brand-panel flex h-8 w-8 items-center justify-center rounded-[9px] font-arabic-display text-lg leading-none text-accent-gold shadow-[var(--shadow-sm),inset_0_1px_0_oklch(1_0_0/12%)]"
            aria-hidden
          >
            ع
          </span>
          {/* On the narrowest phones (or with Display Zoom) the mark alone
              carries the brand, so the stats and menu never get pushed off
              screen. */}
          <span className="truncate max-[359px]:sr-only">
            Arabic <span className="text-primary">AMAR</span>
          </span>
        </Link>

        <nav
          aria-label="Primary"
          // Tablets and sideways phones: a row of its own, as one row is too narrow.
          className="hidden items-center md:max-xl:order-last md:max-xl:w-full md:max-xl:justify-between xl:ml-2 gap-0.5 rounded-xl bg-muted/60 p-1 ring-1 ring-inset ring-hairline md:flex"
        >
          {NAV.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "whitespace-nowrap rounded-[9px] px-3 py-1.5 text-[13px] font-medium transition-colors focus-ring",
                  active
                    ? "bg-card text-foreground shadow-[0_0_0_1px_var(--hairline),var(--shadow-sm)]"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        <div className="ml-auto flex shrink-0 items-center gap-2 sm:gap-3">
          <div className="flex items-center gap-0.5 rounded-xl bg-muted/60 p-1 ring-1 ring-inset ring-hairline sm:gap-1.5">
            <div
              className={cn(
                "chip !bg-transparent !px-2 !shadow-none hover:!bg-card/70 sm:!px-2.5",
                streakActive ? "text-foreground" : "text-muted-foreground",
              )}
              title={
                streakActive
                  ? `You're on a ${streak}-day streak!`
                  : "Practice today to start a streak."
              }
            >
              <Flame
                className={cn(
                  "h-3.5 w-3.5",
                  streakActive ? "text-accent-gold" : "text-muted-foreground",
                )}
                aria-hidden
              />
              <span>{streak}</span>
              <span className="hidden sm:inline">streak</span>
            </div>
            <FreezeChip count={freezesAvailable} />
            {sync.configured ? (
              <SyncChip status={sync.status} signedIn={Boolean(sync.user)} />
            ) : null}
            <DailyGoalChip seen={seen} goal={goal} ratio={goalRatio} />
            <FeedbackToggle className="!bg-transparent !shadow-none hover:!bg-card/70 max-md:!hidden" />
            <ThemeToggle className="!bg-transparent !shadow-none hover:!bg-card/70 max-md:!hidden" />
            <PhoneMenu
              hidden={hidden}
              pathname={pathname}
              freezes={freezesAvailable}
              sync={
                sync.configured
                  ? { signedIn: Boolean(sync.user), status: sync.status }
                  : null
              }
            />
          </div>
          <AboutNavLink pathname={pathname} />
        </div>
      </div>
    </header>
  );
}

function SyncChip({ signedIn, status }: { signedIn: boolean; status: string }) {
  const label = signedIn ? (status === "syncing" ? "syncing" : "synced") : "guest";
  return (
    <Link
      href="/sync"
      className={cn(
        "chip hidden !bg-transparent !shadow-none hover:!bg-card/70 focus-ring sm:inline-flex",
        signedIn ? "" : "text-muted-foreground",
      )}
      title={signedIn ? "Progress sync is enabled." : "Sign in to sync progress across devices."}
    >
      <span
        className={cn(
          "h-2 w-2 rounded-full",
          signedIn ? "bg-success" : "bg-muted-foreground",
        )}
      />
      <span>{label}</span>
    </Link>
  );
}

function AboutNavLink({ pathname }: { pathname: string }) {
  const active = pathname.startsWith(ABOUT.href);
  return (
    <Link
      href={ABOUT.href}
      aria-current={active ? "page" : undefined}
      className={cn(
        "hidden whitespace-nowrap rounded-[9px] px-3 py-1.5 text-[13px] font-medium transition-colors focus-ring md:inline-flex",
        active
          ? "bg-card text-foreground shadow-[0_0_0_1px_var(--hairline),var(--shadow-sm)]"
          : "text-muted-foreground hover:text-foreground",
      )}
      title="About Arabic AMAR"
    >
      {ABOUT.label}
    </Link>
  );
}

function FreezeChip({ count }: { count: number }) {
  if (count <= 0) return null;
  return (
    <div
      className="chip hidden !bg-accent-gold-soft !shadow-none text-foreground hover:!bg-accent-gold-soft sm:inline-flex"
      title={`${count} streak freeze${count === 1 ? "" : "s"} available — automatically saves your streak if you miss a day. Refills every 7 days.`}
    >
      <Snowflake className="h-3.5 w-3.5 text-primary" aria-hidden />
      <span className="tabular-nums">{count}</span>
    </div>
  );
}

function DailyGoalChip({
  seen,
  goal,
  ratio,
}: {
  seen: number;
  goal: number;
  ratio: number;
}) {
  const done = seen >= goal;
  return (
    <div
      className={cn(
        "chip !bg-transparent !px-2 !shadow-none text-foreground hover:!bg-card/70 sm:!px-2.5",
        done && "!bg-success-soft hover:!bg-success-soft",
      )}
      title={`${seen} of ${goal} cards practiced today`}
    >
      <Target
        className={cn(
          "h-3.5 w-3.5",
          done ? "text-success" : "text-muted-foreground",
        )}
        aria-hidden
      />
      <div className="hidden h-1.5 w-12 overflow-hidden rounded-full bg-muted sm:block">
        <div
          className={cn(
            "h-full rounded-full",
            done ? "bg-success" : "bg-primary",
          )}
          style={{ width: `${Math.round(ratio * 100)}%` }}
        />
      </div>
      <span className="tabular-nums">
        {seen}/{goal}
      </span>
    </div>
  );
}

/**
 * Phones only. The sound and theme switches, sync and About live here instead
 * of in the bar: they're changed rarely, and on a 320–390px screen the bar
 * only has room for what you glance at every day (streak and today's goal).
 */
function PhoneMenu({
  hidden,
  pathname,
  freezes,
  sync,
}: {
  hidden: boolean;
  pathname: string;
  freezes: number;
  sync: { signedIn: boolean; status: string } | null;
}) {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const panelId = useId();
  const sounds = useFeedbackPreference();
  const themePref = useThemePreference();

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
    function onPointerDown(event: PointerEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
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
    <div ref={rootRef} className="md:hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls={panelId}
        aria-label="Settings and more"
        className={cn(
          "icon-btn focus-ring !shadow-none",
          open ? "!bg-card text-foreground" : "!bg-transparent",
        )}
      >
        <Ellipsis className="h-4 w-4" aria-hidden />
      </button>

      {open ? (
        <div
          id={panelId}
          className="phone-menu surface absolute right-3 top-[calc(100%+0.375rem)] w-[min(18rem,calc(100vw-1.5rem))] p-1.5 text-sm"
        >
          {/* Grammar has no tab of its own on phones: five is all that fits. */}
          <MenuLink href="/grammar" icon={ScrollText} label="Grammar" />
          <div className="my-1 h-px bg-hairline" role="separator" />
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
          {freezes > 0 ? (
            <div className="flex min-h-11 items-center gap-3 px-3 text-muted-foreground">
              <Snowflake className="h-4 w-4 text-primary" aria-hidden />
              <span>
                {freezes} streak freeze{freezes === 1 ? "" : "s"} ready
              </span>
            </div>
          ) : null}
          <div className="my-1 h-px bg-hairline" role="separator" />
          {sync ? (
            <MenuLink href="/sync" icon={RefreshCw} label="Sync progress">
              <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    sync.signedIn ? "bg-success" : "bg-muted-foreground",
                  )}
                  aria-hidden
                />
                {sync.signedIn
                  ? sync.status === "syncing"
                    ? "Syncing"
                    : "On"
                  : "Off"}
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
      className="flex min-h-11 w-full items-center gap-3 rounded-[10px] px-3 text-left font-medium active:bg-muted focus-ring"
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
      className="flex min-h-11 items-center gap-3 rounded-[10px] px-3 font-medium active:bg-muted focus-ring"
    >
      <Icon className="h-4 w-4 text-muted-foreground" aria-hidden />
      <span className="flex-1">{label}</span>
      {children}
      <ChevronRight className="h-4 w-4 text-muted-foreground" aria-hidden />
    </Link>
  );
}
