import { writeFileSync } from "node:fs";

import heard from "../content/audio-asr.json";
import manifest from "../content/audio-manifest.json";
import review from "../content/audio-review.json";
import type { AudioReview } from "../src/lib/audio";
import { findClearRecordings } from "../src/lib/listening";

const clear = findClearRecordings(Object.keys(manifest.entries), review as AudioReview, heard);
writeFileSync("content/audio-listening.json", `${JSON.stringify(clear, null, 2)}\n`);
console.log(`${clear.length} recordings are clear enough for listening questions.`);
