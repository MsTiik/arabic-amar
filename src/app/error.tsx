"use client";

/** Shown inside the normal page frame when a page breaks. */
export default function ErrorPage({ unstable_retry }: { unstable_retry: () => void }) {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16 text-center">
      <h1 className="page-title">Something went wrong</h1>
      <p className="mt-3 text-muted-foreground">
        This page didn&apos;t load properly. Your saved progress is safe.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <button type="button" onClick={() => unstable_retry()} className="btn btn-primary">
          Try again
        </button>
        {/* A full reload, in case the app itself is what broke. */}
        {/* eslint-disable-next-line @next/next/no-html-link-for-pages */}
        <a href="/" className="btn btn-secondary">
          Go to the homepage
        </a>
      </div>
    </div>
  );
}
