"use client";

import { Volume2, VolumeX } from "lucide-react";

import { feedbackActions, useFeedbackPreference } from "@/lib/feedback";
import { cn } from "@/lib/cn";

/**
 * Mutes the answer chimes (and vibration) during practice. On by default;
 * word pronunciation has its own switch inside practice sessions.
 * Mirrors the ThemeToggle: shows the icon for the *current* state.
 */
export function FeedbackToggle({ className }: { className?: string }) {
  const pref = useFeedbackPreference();
  const on = pref === "on";
  const Icon = on ? Volume2 : VolumeX;
  const label = on ? "Mute answer sounds" : "Unmute answer sounds";

  return (
    <button
      type="button"
      onClick={() => feedbackActions.toggle()}
      title={`Answer sounds: ${on ? "On" : "Off"}. ${label}.`}
      aria-label={label}
      className={cn("icon-btn focus-ring", className)}
    >
      <Icon className="h-4 w-4" aria-hidden />
    </button>
  );
}
