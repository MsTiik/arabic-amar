import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { CurriculumLevelCard } from "@/components/curriculum-level-card";
import { HomeHero, ResetProgressButton } from "@/components/dashboard-hero";
import { FoundationsCard } from "@/components/foundations-card";
import { NamesOfAllahTeaser } from "@/components/names-of-allah-teaser";
import { RefreshContentButton } from "@/components/refresh-content-button";
import { CURRICULUM_LEVELS } from "@/data/curriculum";
import { getCourseStats } from "@/lib/course-stats";
import { getSiteContent } from "@/lib/content";
import { getStudyContent } from "@/lib/study-cards";

export default function Home() {
  const content = getSiteContent();
  const stats = getCourseStats(content);
  const study = getStudyContent(content);

  return (
    <div className="ambient-hero mx-auto w-full max-w-6xl px-4 py-5 sm:py-7">
      <HomeHero vocab={study.vocab} topics={study.topics} />

      <section className="mt-12">
        <header className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-4">
          <div>
            <p className="eyebrow">Courses</p>
            <h2 className="font-display mt-1 text-[1.75rem] leading-tight">Choose your course</h2>
            <p className="mt-1 text-sm text-muted-foreground">
              Start with reading foundations, then follow Level 1 or continue into Level 2.
            </p>
            <p className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-muted-foreground">
              <Link href="/vocabulary" className="rounded hover:text-foreground focus-ring">
                <span className="font-semibold text-foreground-soft tabular-nums">{stats.words}</span> words
              </Link>
              <span aria-hidden>·</span>
              <Link href="/grammar" className="rounded hover:text-foreground focus-ring">
                <span className="font-semibold text-foreground-soft tabular-nums">{content.rules.length}</span> grammar rules
              </Link>
              <span aria-hidden>·</span>
              <Link href="/topics" className="rounded hover:text-foreground focus-ring">
                <span className="font-semibold text-foreground-soft tabular-nums">{stats.levelOneLessons}</span> Level 1 lessons
              </Link>
              <span aria-hidden>·</span>
              <Link href="/levels/level-2" className="rounded hover:text-foreground focus-ring">
                <span className="font-semibold text-foreground-soft tabular-nums">{stats.levelTwoTopics}</span> Level 2 topics
              </Link>
            </p>
          </div>
          <Link
            href="/topics"
            className="btn btn-secondary btn-sm shrink-0 self-start sm:self-auto focus-ring"
          >
            View all
            <ArrowRight className="h-3.5 w-3.5" aria-hidden />
          </Link>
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

      <div className="mt-10">
        <NamesOfAllahTeaser />
      </div>

      <div className="mt-10 flex justify-center">
        <ResetProgressButton />
      </div>

      <RefreshContentButton />
    </div>
  );
}
