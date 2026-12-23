"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

import { cn } from "@/lib/cn";

interface Props {
  open: boolean;
  title: string;
  description?: ReactNode;
  children: ReactNode;
  onClose: () => void;
  tone?: "default" | "danger";
}

/** A pop-up. Keyboard focus moves in, stays in, and returns to where it was. */
export function AppDialog({ open, ...props }: Props) {
  return open ? <DialogPanel {...props} /> : null;
}

const FOCUSABLE = "a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)";

function DialogPanel({
  title,
  description,
  children,
  onClose,
  tone = "default",
}: Omit<Props, "open">) {
  const titleId = useId();
  const descriptionId = useId();

  const panelRef = useRef<HTMLDivElement>(null);
  // Read while first rendering: a field with autoFocus takes over right after.
  const [opener] = useState(() => document.activeElement);

  useEffect(() => {
    const panel = panelRef.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus({ preventScroll: true });
    return () => {
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true });
    };
  }, [opener]);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
      if (event.key !== "Tab") return;
      const items = [...(panelRef.current?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? [])];
      const edge = event.shiftKey ? items.at(0) : items.at(-1);
      const next = event.shiftKey ? items.at(-1) : items.at(0);
      const current = document.activeElement;
      if (next && (current === edge || current === panelRef.current || !panelRef.current?.contains(current))) {
        event.preventDefault();
        next.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Rendered on <body>: inside a page section with its own stacking context
  // (the homepage), the phone tab bar would cover the dialog's buttons.
  return createPortal(
    <div
      // Phones: a bottom sheet, within thumb reach and clear of the home
      // indicator. Larger screens: a centred card.
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/30 backdrop-blur-sm sm:items-center sm:px-4 sm:py-6"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descriptionId : undefined}
        className="app-dialog-panel surface outline-none max-h-[calc(100dvh-1.5rem)] w-full max-w-md overflow-y-auto overscroll-contain p-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] shadow-2xl max-sm:rounded-b-none max-sm:rounded-t-[20px] sm:max-h-[calc(100dvh-3rem)] sm:pb-5"
      >
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id={titleId}
              className={cn(
                "text-lg font-semibold tracking-tight",
                tone === "danger" ? "text-danger" : "text-foreground",
              )}
            >
              {title}
            </h2>
            {description ? (
              <p id={descriptionId} className="mt-1 text-sm text-muted-foreground">
                {description}
              </p>
            ) : null}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="icon-btn"
            aria-label="Close dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
        <div className="mt-4">{children}</div>
      </div>
    </div>,
    document.body,
  );
}
