import { pageMeta } from "@/lib/page-meta";
import { NamesOfAllahClient } from "@/components/names-of-allah-client";

export const metadata = pageMeta(
  "/vocabulary/names-of-allah",
  "Names of Allah",
  "Learn the Names of Allah in 11 short sets, each name with its meaning and source.",
);

export default function NamesOfAllahPage() {
  return <NamesOfAllahClient />;
}
