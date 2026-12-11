export type ExitReason = "exit_button" | "left_page";

export interface ExitTracker {
  /** Report leaving an unfinished session; sends at most once per run. */
  exit(reason: ExitReason): void;
  /** The session finished: no exit event for this run. */
  complete(): void;
  /** A new run started ("Run again"): arm the tracker again. */
  reset(): void;
}

/**
 * Makes sure a practice session reports at most one `practice_session_exited`
 * event, and none once it has completed. The exit button, `pagehide` and the
 * runner unmounting can all fire for the same departure.
 */
export function createExitTracker(send: (reason: ExitReason) => void): ExitTracker {
  let settled = false;
  return {
    exit(reason) {
      if (settled) return;
      settled = true;
      send(reason);
    },
    complete() {
      settled = true;
    },
    reset() {
      settled = false;
    },
  };
}
