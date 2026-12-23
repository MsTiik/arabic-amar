import type { Metadata } from "next";

import { ProgressSyncPanel } from "@/components/progress-sync-panel";

export const metadata: Metadata = {
  title: "Sync your progress",
  description: "Sign in with your email to use the same Arabic Amar progress on your phone and computer.",
  robots: { index: false },
};

export default function SyncPage() {
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8 sm:py-12">
      <ProgressSyncPanel />
    </div>
  );
}
