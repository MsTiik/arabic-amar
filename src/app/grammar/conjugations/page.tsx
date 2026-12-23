import { pageMeta } from "@/lib/page-meta";
import Link from "next/link";

import { ConjugationTable } from "@/components/conjugation-table";
import { getSiteContent } from "@/lib/content";

export const metadata = pageMeta(
  "/grammar/conjugations",
  "Verb conjugations",
  "Tables showing how Arabic verbs change for I, you, he, she and they, in the past, present and command.",
);

export default function ConjugationsPage() {
  const content = getSiteContent();
  const past = content.conjugations.filter((c) => c.tense === "past");
  const presentFuture = content.conjugations.filter(
    (c) => c.tense === "present-future",
  );
  const command = content.conjugations.filter((c) => c.tense === "command");
  const intro = content.grammarIntros.find((g) => g.section === "conjugations");

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <header className="mb-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          <Link
            href="/grammar"
            className="hover:text-foreground hover:underline"
          >
            Grammar reference
          </Link>{" "}
          / Verb conjugations
        </p>
        <h1 className="mt-1 page-title">
          Verb conjugations (
          <span lang="ar" dir="rtl">
            تَصْرِيف الأَفْعَال
          </span>
          )
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          Past tense (<span lang="ar-Latn" className="italic">Māḍī</span>),
          present / future tense (
          <span lang="ar-Latn" className="italic">Muḍāriʿ</span>), and command
          forms. Switch tense with the tabs.
        </p>
        <p className="mt-2 text-sm">
          <Link href="/levels/level-2/verbs-pronouns-and-commands#past-and-present" className="font-medium text-primary hover:underline">
            Level 2: past and present for every pronoun, with “you two” and “they two” →
          </Link>
        </p>
      </header>

      {intro && intro.paragraphs.length > 0 ? (
        <section className="mb-8 surface p-5 sm:p-6">
          <h2 className="mb-3 text-muted-foreground eyebrow">
            About the tenses
          </h2>
          <div className="space-y-3 text-sm leading-relaxed text-foreground-soft sm:text-base">
            {intro.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>
      ) : null}

      <ConjugationTable past={past} presentFuture={presentFuture} command={command} />
    </div>
  );
}
