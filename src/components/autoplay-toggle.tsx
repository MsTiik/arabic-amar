"use client";

import { Volume2, VolumeX } from "lucide-react";

import { autoplayActions, useAutoplayPreference } from "@/lib/autoplay";
import { cn } from "@/lib/cn";

/**
 * The practice-session sound switch. When on, a word is pronounced when a
 * flashcard flips and right after each answer. Answer chimes are separate
 * and always play (they can be muted from the top bar).
 */
export function AutoplayToggle({ className }: { className?: string }) {
  const pref = useAutoplayPreference();
  const on = pref === "on";
  const Icon = on ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={() => autoplayActions.toggle()}
      title={
        on
          ? "Pronunciation is on: words are read aloud. Tap to turn off."
          : "Pronunciation is off. Tap to have words read aloud."
      }
      className={cn(
        "focus-ring inline-flex h-9 items-center gap-1.5 rounded-full border px-3 text-xs font-semibold transition-colors",
        on
          ? "border-primary/50 bg-primary/10 text-primary hover:bg-primary/20"
          : "border-hairline bg-card text-muted-foreground hover:bg-muted hover:text-foreground",
        className,
      )}
    >
      <Icon className="h-4 w-4" aria-hidden />
      <span className="hidden min-[400px]:inline">Pronunciation</span>
      <span>{on ? "On" : "Off"}</span>
    </button>
  );
}
