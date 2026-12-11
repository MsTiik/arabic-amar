import { describe, expect, test } from "vitest";

import { createExitTracker, type ExitReason } from "../../src/lib/session-exit";

function setup() {
  const sent: ExitReason[] = [];
  const tracker = createExitTracker((reason) => sent.push(reason));
  return { sent, tracker };
}

describe("createExitTracker", () => {
  test("sends once on exit_button then unmount", () => {
    const { sent, tracker } = setup();
    tracker.exit("exit_button");
    tracker.exit("left_page");
    expect(sent).toEqual(["exit_button"]);
  });

  test("pagehide then unmount sends one left_page", () => {
    const { sent, tracker } = setup();
    tracker.exit("left_page");
    tracker.exit("left_page");
    expect(sent).toEqual(["left_page"]);
  });

  test("never sends after complete", () => {
    const { sent, tracker } = setup();
    tracker.complete();
    tracker.exit("exit_button");
    tracker.exit("left_page");
    expect(sent).toEqual([]);
  });

  test("reset (run again) re-arms it", () => {
    const { sent, tracker } = setup();
    tracker.complete();
    tracker.reset();
    tracker.exit("left_page");
    expect(sent).toEqual(["left_page"]);
  });
});
