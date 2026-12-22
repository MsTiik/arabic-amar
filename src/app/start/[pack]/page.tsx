import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { ArabicText } from "@/components/arabic-text";
import { LessonPackSession } from "@/components/lesson-pack-session";
import { LESSON_PACKS } from "@/data/lesson-packs";
import { getSiteContent } from "@/lib/content";
import {
  getLessonPack,
  lessonPackDescription,
  lessonPackHref,
  lessonPackPreviewImage,
  lessonPackWords,
} from "@/lib/lesson-packs";
import { getStudyContent } from "@/lib/study-cards";

interface PageProps {
  params: Promise<{ pack: string }>;
}

// Only the packs that exist; any other address shows src/app/not-found.tsx.
export const dynamicParams = false;

export function generateStaticParams() {
  return LESSON_PACKS.map(({ slug }) => ({ pack: slug }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const pack = getLessonPack((await params).pack);
  if (!pack) return {};
  const title = `${pack.title}: ${pack.wordIds.length} Arabic words`;
  const description = lessonPackDescription(pack);
  const image = {
    url: lessonPackPreviewImage(pack),
    width: 1200,
    height: 630,
    alt: `${pack.title}. ${pack.wordIds.length} Arabic words, about 3 minutes. ${pack.preview.arabic} means ${pack.preview.english}.`,
  };
  return {
    title,
    description,
    alternates: { canonical: lessonPackHref(pack) },
    // Setting openGraph here replaces the site-wide one, so repeat its basics.
    openGraph: {
      type: "website",
      siteName: "Arabic Amar",
      locale: "en_GB",
      url: lessonPackHref(pack),
      title,
      description,
      images: [image],
    },
    twitter: { card: "summary_large_image", title, description, images: [image] },
  };
}

export default async function LessonPackPage({ params }: PageProps) {
  const pack = getLessonPack((await params).pack);
  if (!pack) notFound();
  const words = lessonPackWords(pack, getStudyContent(getSiteContent()).vocab);
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-4 sm:py-10">
      <h1 className="sr-only">
        {pack.title}: {words.length} Arabic words
      </h1>
      <LessonPackSession key={pack.slug} pack={pack} words={words}>
        {/* What people see until saved progress can be read. */}
        <div className="session-shell surface p-8 text-center">
          <p className="section-label">{pack.title}</p>
          <ArabicText variant="display" className="mt-4 text-6xl leading-relaxed">
            {pack.preview.arabic}
          </ArabicText>
          <p className="mt-4 text-sm text-muted-foreground">
            {words.length} words, about 3 minutes
          </p>
        </div>
      </LessonPackSession>
    </div>
  );
}
