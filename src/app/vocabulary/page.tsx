import { pageMeta } from "@/lib/page-meta";
import { NamesOfAllahTeaser } from "@/components/names-of-allah-teaser";
import { QuranFrequencyDeck } from "@/components/quran-frequency-deck";
import { VocabBankClient, type BankTopic } from "@/components/vocab-bank-client";
import { getCourseStats } from "@/lib/course-stats";
import { getSiteContent } from "@/lib/content";
import { NAMES_OF_ALLAH_TOPIC_SLUG } from "@/lib/names-of-allah";
import { getVocabularyBankContent } from "@/lib/vocabulary-bank";

export const metadata = pageMeta(
  "/vocabulary",
  "Vocabulary bank",
  "Search every word in the course in Arabic, English or transliteration, or browse them lesson by lesson.",
);

export default function VocabularyPage() {
  const content = getSiteContent();
  const bank = getVocabularyBankContent(content);
  const levelOne = new Set(content.topics.map((topic) => topic.slug));
  const topics = [...bank.topics]
    .sort((a, b) => a.order - b.order)
    .map((topic): BankTopic => ({
      slug: topic.slug,
      name: topic.name.replace(/^Level 2 · /, ""),
      nameArabic: topic.nameArabic,
      count: bank.vocab.filter((entry) => entry.topicSlugs.includes(topic.slug)).length,
      group: levelOne.has(topic.slug) ? "Level 1" : topic.slug === NAMES_OF_ALLAH_TOPIC_SLUG ? "More" : "Level 2",
    }));

  return (
    <div className="mx-auto w-full max-w-6xl space-y-8 px-4 py-6 sm:py-10">
      <header>
        <h1 className="page-title">Vocabulary bank</h1>
        <p className="mt-1.5 max-w-2xl text-sm text-muted-foreground">
          The {getCourseStats(content).words} words you can practise, plus their plurals, verb forms and the words
          in every story: {bank.vocab.length.toLocaleString("en")} entries in all.
        </p>
      </header>
      <VocabBankClient topics={topics} hasExtras={bank.vocab.some((entry) => entry.isExtra)} />
      <QuranFrequencyDeck />
      <NamesOfAllahTeaser />
    </div>
  );
}
