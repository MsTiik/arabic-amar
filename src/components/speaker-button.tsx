"use client";

import { useEffect, useId } from "react";
import { Loader2, Square, Volume2, VolumeX } from "lucide-react";

import { trackEvent } from "@/lib/analytics";
import { getAudioForWord } from "@/lib/audio";
import { cn } from "@/lib/cn";
import { playWordUrl, stopWord, useWordPlayerStatus } from "@/lib/word-player";

interface Props {
  /** The Arabic word to play. Looked up by diacritic-stripped form. */
  arabic: string;
  /** A short readable description of the word for the aria-label
   *  (e.g. English gloss). */
  label?: string;
  /** Visual size hint. `sm` for inline / dense rows, `md` for cards. */
  size?: "sm" | "md";
  className?: string;
  /** Override: pass a fully-resolved URL (e.g. for Qur'an ayah audio). */
  url?: string;
  /** Override the aria-label entirely (e.g. "Play recitation of Qur'an 20:14"). */
  ariaLabel?: string;
  /** Keep a disabled icon visible when no vocabulary recording exists. */
  showUnavailable?: boolean;
}

/** A small, unobtrusive speaker button that plays a human recording of the
 *  given Arabic word. Words without a vetted recording get no button (or a
 *  disabled one with `showUnavailable`) rather than a synthesised voice. */
export function SpeakerButton({
  arabic,
  label,
  size = "md",
  className,
  url,
  ariaLabel,
  showUnavailable = false,
}: Props) {
  const owner = useId();
  const state = useWordPlayerStatus(owner);

  const entry = url ? null : getAudioForWord(arabic);
  const playUrl = url ?? entry?.url;

  // Unmounting (e.g. moving to the next question) silences this button's
  // word, but never a word some other caller has started since.
  useEffect(() => () => stopWord(owner), [owner]);

  const sizeClass =
    size === "sm"
      ? "h-8 w-8 rounded-[9px] p-1.5 text-xs"
      : "h-9 w-9 rounded-[10px] p-1.5 text-sm";

  const unavailableLabel =
    label ? `Audio unavailable for ${label}` : "Audio unavailable";

  if (!playUrl) {
    if (!showUnavailable) return null;
    return (
      <span
        aria-label={unavailableLabel}
        title={unavailableLabel}
        className={cn(
          "inline-flex shrink-0 items-center justify-center border border-dashed border-hairline bg-background-soft text-muted-foreground",
          sizeClass,
          className,
        )}
        role="img"
      >
        <VolumeX
          className="h-4 w-4"
          aria-hidden="true"
        />
      </span>
    );
  }

  function play(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!playUrl) return;
    // A second tap while loading or playing stops instead of restarting,
    // like a play/stop button.
    if (state === "playing" || state === "loading") {
      stopWord(owner);
      return;
    }
    trackEvent("audio_played", { source: "word", mode: "recording" });
    playWordUrl(playUrl, owner);
  }

  const labelText =
    ariaLabel ??
    (label ? `Play pronunciation of ${label}` : "Play pronunciation");

  const iconSize = size === "sm" ? "h-4 w-4" : "h-[1.125rem] w-[1.125rem]";

  let Icon = Volume2;
  if (state === "loading") Icon = Loader2;
  else if (state === "playing") Icon = Square;
  else if (state === "error") Icon = VolumeX;

  return (
    <button
      type="button"
      onClick={play}
      aria-label={labelText}
      title={labelText}
      className={cn(
        "tap-target inline-flex shrink-0 items-center justify-center border border-hairline bg-background-soft text-foreground-soft transition-colors hover:bg-muted hover:text-foreground focus-ring",
        sizeClass,
        state === "playing" && "border-primary text-primary",
        state === "error" && "border-danger text-danger",
        className,
      )}
    >
      <Icon
        className={cn(iconSize, state === "loading" && "animate-spin")}
        aria-hidden="true"
      />
    </button>
  );
}
