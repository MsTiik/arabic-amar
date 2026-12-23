/**
 * Fetches the Google Doc, parses it, and writes `content/content.json`.
 *
 * Run via:
 *   npm run content:build              # fetch from Google + parse
 *   npm run content:build -- --local   # parse a local docx (env: LOCAL_DOCX_PATH)
 */

import fs from "node:fs/promises";
import path from "node:path";

import { createContentQaReport } from "../src/lib/content-qa";
import { parseDocxBuffer } from "../src/lib/parser";
import {
  applyLevelOneHouseStyle,
  applySpellingFixes,
  correctBodyPartDemonstratives,
  correctConjugationLabels,
  correctKnownVocabulary,
  correctNumbersAndTime,
  dedupeLongRepeatedEnglish,
  deriveVerbCardsForEmptyLessons,
  fillIslamicMonthGlosses,
  splitMarketplaceAndColours,
} from "../src/lib/post-process";
import { fetchDocxBytes, getDocId, getDocUrl } from "../src/lib/source";
import { getLevelTwoStudyCards } from "../src/lib/study-cards";

const OUTPUT_PATH = path.resolve(process.cwd(), "content", "content.json");
const QA_OUTPUT_PATH = path.resolve(process.cwd(), "content", "content-qa.json");

async function loadBuffer(): Promise<Buffer> {
  const localPath = process.env.LOCAL_DOCX_PATH;
  if (localPath) {
    console.log(`[content] reading local docx from ${localPath}`);
    return await fs.readFile(localPath);
  }
  const docId = getDocId();
  console.log(`[content] fetching ${getDocUrl(docId)}`);
  const ab = await fetchDocxBytes(docId);
  return Buffer.from(ab);
}

async function main(): Promise<void> {
  const buf = await loadBuffer();
  const { content: raw, warnings } = await parseDocxBuffer(buf, { verbose: true });
  const transformed = splitMarketplaceAndColours(
    correctConjugationLabels(
      deriveVerbCardsForEmptyLessons(
        correctNumbersAndTime(
          correctKnownVocabulary(
            fillIslamicMonthGlosses(applySpellingFixes(dedupeLongRepeatedEnglish(raw))),
          ),
        ),
        getLevelTwoStudyCards(),
      ),
    ),
  );
  // House style last, so it also covers words added by the steps above.
  const content = applyLevelOneHouseStyle(correctBodyPartDemonstratives(transformed.content));
  for (const warning of transformed.warnings) {
    warnings.push({
      code: "content-transform-warning",
      message: warning,
      severity: "warning",
    });
  }

  if (warnings.length > 0) {
    console.warn(`[content] parser produced ${warnings.length} warning(s):`);
    for (const warning of warnings) console.warn("   -", warning.message);
  }

  console.log(`[content] lessons=${content.lessons.length} topics=${content.topics.length}`);
  console.log(`[content] vocab=${content.vocab.length} rules=${content.rules.length}`);
  const totalNotes = content.topics.reduce((n, t) => n + (t.notes?.length ?? 0), 0);
  if (totalNotes > 0) {
    console.log(`[content] ${totalNotes} topic note(s)`);
  }

  await fs.mkdir(path.dirname(OUTPUT_PATH), { recursive: true });
  await fs.writeFile(OUTPUT_PATH, JSON.stringify(content, null, 2) + "\n", "utf8");
  const qaReport = createContentQaReport(content, warnings, content.fetchedAt);
  await fs.writeFile(QA_OUTPUT_PATH, JSON.stringify(qaReport, null, 2) + "\n", "utf8");
  console.log(`[content] wrote ${OUTPUT_PATH}`);
  console.log(
    `[content] QA issues=${qaReport.totals.issues} (${qaReport.issues
      .map((issue) => `${issue.code}:${issue.count}`)
      .join(", ")})`,
  );
  console.log(`[content] wrote ${QA_OUTPUT_PATH}`);

  // A parser warning means part of the source document was dropped (e.g. a
  // table shape the parser doesn't know). Fail loudly instead of shipping a
  // lesson with silently missing words. The previous deployment stays live.
  // Set CONTENT_ALLOW_PARSER_WARNINGS=1 to override for a one-off build.
  const parserWarnings = warnings.filter((warning) => warning.code === "parser-warning");
  if (parserWarnings.length > 0 && process.env.CONTENT_ALLOW_PARSER_WARNINGS !== "1") {
    throw new Error(
      `${parserWarnings.length} parser warning(s): part of the source document was not imported. ` +
        "Teach src/lib/parser.ts the new shape, or set CONTENT_ALLOW_PARSER_WARNINGS=1 to build anyway.",
    );
  }
}

void main().catch((err) => {
  console.error("[content] build failed:", err);
  process.exit(1);
});
