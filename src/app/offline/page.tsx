import type { Metadata } from "next";

export const metadata: Metadata = { title: "You're offline", robots: { index: false } };

/** Shown by the service worker (public/sw.js) for a page this device hasn't saved. */
export default function OfflinePage() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16 text-center">
      <h1 className="page-title">You&apos;re offline</h1>
      <p className="mt-3 text-muted-foreground">
        This page isn&apos;t saved on your device yet. Practice and the vocabulary bank work without a
        connection, and your progress is kept.
      </p>
      {/* Plain links: without a connection only a full page load can use the saved copy. */}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <a href="/practice" className="btn btn-primary">
          Go to Practice
        </a>
        <a href="/vocabulary" className="btn btn-secondary">
          Vocabulary bank
        </a>
      </div>
    </div>
  );
}
