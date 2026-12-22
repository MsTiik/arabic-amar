import { useEffect } from "react";

const DIGITS = ["123456789", "١٢٣٤٥٦٧٨٩"];

type KeyPress = Pick<KeyboardEvent, "key" | "repeat" | "altKey" | "ctrlKey" | "metaKey">;

/** Which answer a key press picks (0 for the first), or null if it isn't one. */
export function choiceFromKey(event: KeyPress, count: number): number | null {
  if (event.repeat || event.altKey || event.ctrlKey || event.metaKey || event.key.length !== 1) return null;
  const index = Math.max(...DIGITS.map((digits) => digits.indexOf(event.key)));
  return index >= 0 && index < count ? index : null;
}

/**
 * Answer with the number keys (Arabic-keyboard digits too), and optionally do
 * something on Space. Quiet while typing or while a dialog is open.
 */
export function useChoiceKeys(
  count: number,
  enabled: boolean,
  onChoose: (index: number) => void,
  onSpace?: () => void,
) {
  // Re-subscribes every render, so the listener always sees current state.
  useEffect(() => {
    if (!enabled) return;
    function onKeyDown(event: KeyboardEvent) {
      const target = event.target instanceof Element ? event.target : null;
      if (event.defaultPrevented || target?.closest("input, textarea, select, [contenteditable]")) return;
      if (document.querySelector('[aria-modal="true"]')) return;
      // On a focused button or link, Space already presses it.
      if (event.key === " " && onSpace && !event.repeat && !target?.closest("button, a, summary")) {
        event.preventDefault();
        onSpace();
        return;
      }
      const index = choiceFromKey(event, count);
      if (index === null) return;
      event.preventDefault();
      onChoose(index);
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });
}
