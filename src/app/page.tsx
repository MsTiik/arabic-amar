import type { Metadata } from "next";
import Link from "next/link";

import { CurriculumLevelCard } from "@/components/curriculum-level-card";
import { HomeHero, ResetProgressButton } from "@/components/dashboard-hero";
import { FoundationsCard } from "@/components/foundations-card";
import { NamesOfAllahTeaser } from "@/components/names-of-allah-teaser";
import { RefreshContentButton } from "@/components/refresh-content-button";
import { CURRICULUM_LEVELS } from "@/data/curriculum";
import { getCourseStats } from "@/lib/course-stats";
import { getSiteContent } from "@/lib/content";
import { getStudyContent } from "@/lib/study-cards";

export const metadata: Metadata = { alternates: { canonical: "/" } };

export default function Home() {
  const content = getSiteContent();
  const stats = getCourseStats(content);
  const study = getStudyContent(content);

  return (
    <div className="ambient-hero mx-auto w-full max-w-6xl px-4 py-6 sm:py-10">
      <HomeHero vocab={study.vocab} topics={study.topics} />

      <section className="mt-14">
        <header className="mb-5">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="section-title">Choose your course</h2>
            <Link
              href="/topics"
              className="tap-target shrink-0 rounded py-1 text-sm font-semibold text-primary underline-offset-4 hover:underline focus-ring"
            >
              See all lessons
            </Link>
          </div>
          <p className="mt-1.5 max-w-xl leading-relaxed text-muted-foreground">
            New to reading Arabic? Begin with Foundations. If you can already read, go straight to
            Level 1.
          </p>
        </header>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <FoundationsCard />
          {CURRICULUM_LEVELS.map((level) => (
            <CurriculumLevelCard
              key={level.slug}
              level={level}
              wordIds={stats.wordIdsByLevel[level.slug]}
            />
          ))}
        </div>
      </section>

      <div className="mt-8">
        <NamesOfAllahTeaser />
      </div>

      <div className="mt-10 flex justify-center">
        <ResetProgressButton />
      </div>

      <RefreshContentButton />
    </div>
  );
}
