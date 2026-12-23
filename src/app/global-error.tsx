"use client";

import "./globals.css";

/** The last resort, when the page frame itself breaks (so it brings its own). */
export default function GlobalError({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <html lang="en">
      <body className="bg-background text-foreground">
        <title>Something went wrong · Arabic Amar</title>
        <main className="mx-auto w-full max-w-xl px-4 py-24 text-center">
          <h1 className="page-title">Something went wrong</h1>
          <p className="mt-3 text-muted-foreground">
            Arabic Amar didn&apos;t load properly. Your saved progress is safe.
          </p>
          <button type="button" onClick={() => unstable_retry()} className="btn btn-primary mt-6">
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
