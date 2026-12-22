import { getSiteContent } from "@/lib/content";
import { packBankWords } from "@/lib/vocab-bank-data";
import { getVocabularyBankContent } from "@/lib/vocabulary-bank";

export const dynamic = "force-static";

/** The words behind /vocabulary, fetched by the page so it opens quickly. */
export function GET() {
  return Response.json(packBankWords(getVocabularyBankContent(getSiteContent()).vocab));
}
