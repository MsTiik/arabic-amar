import posthog from "posthog-js";
import { track as vercelTrack } from "@vercel/analytics";

/**
 * Product analytics. Every key action goes through `trackEvent` so the event
 * names stay in one typed place and land in both PostHog (funnels, retention)
 * and Vercel Web Analytics (custom events, on plans that support them).
 *
 * PostHog only initialises when NEXT_PUBLIC_POSTHOG_KEY is set (production),
 * so local dev and preview deploys don't pollute the numbers.
 */
type Props = Record<string, string | number | boolean | null | undefined>;

export interface AnalyticsEvents {
  practice_session_started: {
    deck_id: string;
    deck_title: string;
    exercise_kind: string;
    question_count: number;
    topic_slug?: string;
    /** Lesson links (/start/<pack>): the pack's slug. */
    lesson_id?: string;
    /** Names of Allah sessions: set 1–11, or 0 for a review-only session. */
    set_number?: number;
  };
  /** An unfinished session ended: how far the learner got before leaving. */
  practice_session_exited: AnalyticsEvents["practice_session_started"] & {
    /** 0-based index of the card the learner had reached. */
    question_index: number;
    /** Graded answers given so far (intro cards don't count). */
    answered: number;
    correct: number;
    wrong: number;
    reason: "exit_button" | "left_page";
  };
  /** A reload carried on from the same card. The reload also sent `practice_session_exited`. */
  practice_session_resumed: AnalyticsEvents["practice_session_started"] & {
    question_index: number;
  };
  practice_session_completed: AnalyticsEvents["practice_session_started"] & {
    correct: number;
    wrong: number;
    accuracy: number;
    best_combo: number;
  };
  /** A lesson link was passed on: from where, and how. */
  lesson_shared: {
    lesson_id: string;
    place: "end_screen";
    method: "share_sheet" | "copy_link";
  };
  audio_played: { source: "word" | "letter"; mode: "recording" | "tts" };
  sync_code_requested: Props;
  /** Signed in by typing the emailed code, or by opening the emailed link. */
  sync_signed_in: { method: "code" | "link" };
  sync_signed_out: Props;
  app_installed: Props;
  /** The one-time "what's new" pop-up was closed: by trying the feature or dismissing it. */
  whats_new_closed: { id: string; action: "try" | "dismiss" };
}

export function isAnalyticsEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_POSTHOG_KEY);
}

export function trackEvent<E extends keyof AnalyticsEvents>(
  event: E,
  props?: AnalyticsEvents[E],
): void {
  if (typeof window === "undefined") return;
  try {
    const clean = Object.fromEntries(
      Object.entries(props ?? {}).filter(([, v]) => v !== undefined),
    ) as Record<string, string | number | boolean | null>;
    if (isAnalyticsEnabled()) posthog.capture(event, clean);
    vercelTrack(event, clean);
  } catch {
    // Analytics must never break the learning experience.
  }
}

/** Link this browser's events to the signed-in sync account (Supabase user
 *  id only — no email) so progress across devices counts as one learner. */
export function identifyLearner(userId: string): void {
  if (!isAnalyticsEnabled()) return;
  try {
    posthog.identify(userId);
  } catch {}
}

export function resetLearner(): void {
  if (!isAnalyticsEnabled()) return;
  try {
    posthog.reset();
  } catch {}
}
