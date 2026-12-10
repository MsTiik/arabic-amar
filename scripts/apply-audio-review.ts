/**
 * Applies decisions downloaded from `audio-review.html` to
 * `content/audio-review.json`: "remove" stops a recording from ever playing,
 * "keep" marks it as verified by ear so it leaves the review list.
 *
 * Usage: npm run audio:apply-review -- ~/Downloads/audio-decisions.json
 */

import fs from "node:fs";
import path from "node:path";

import type { AudioReview } from "../src/lib/audio";

const file = process.argv[2];
if (!file) {
  console.error("Usage: npm run audio:apply-review -- <audio-decisions.json>");
  process.exit(1);
}

const REVIEW_PATH = path.resolve(__dirname, "..", "content", "audio-review.json");
const review = JSON.parse(fs.readFileSync(REVIEW_PATH, "utf8")) as AudioReview;
const { decisions } = JSON.parse(fs.readFileSync(file, "utf8")) as {
  decisions: Record<string, "keep" | "remove">;
};

const today = new Date().toISOString().slice(0, 10);
const verified = new Set(review.verified);
let removed = 0;
let kept = 0;
for (const [key, decision] of Object.entries(decisions)) {
  if (decision === "remove") {
    review.removed[key] = `Removed after listening review (${today})`;
    delete review.readings[key];
    verified.delete(key);
    removed++;
  } else {
    delete review.removed[key];
    verified.add(key);
    kept++;
  }
}
review.verified = [...verified].sort();

fs.writeFileSync(REVIEW_PATH, `${JSON.stringify(review, null, 2)}\n`);
console.log(`Applied ${removed} removals and ${kept} keeps to content/audio-review.json.`);
