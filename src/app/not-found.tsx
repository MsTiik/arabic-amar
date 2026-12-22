import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="mx-auto w-full max-w-xl px-4 py-16 text-center">
      <h1 className="page-title">We couldn&apos;t find that page</h1>
      <p className="mt-3 text-muted-foreground">
        The link may be old or missing a letter. You can still start learning from here.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link href="/practice" className="btn btn-primary">
          Go to Practice
        </Link>
        <Link href="/topics" className="btn btn-secondary">
          See all lessons
        </Link>
      </div>
    </div>
  );
}
