/**
 * Builds `audio-review.html`: a standalone page (not part of the site) for
 * listening to the word recordings that automatic checks could not vouch
 * for, and marking each one Keep or Remove.
 *
 * A recording is "vouched for" when speech recognition (content/audio-asr.json,
 * from Whisper large-v3-turbo) heard close to the letters of the word it is
 * filed under. Recordings already decided in content/audio-review.json
 * (removed, verified, or pinned to one reading) are left out. The page asks
 * one thing per recording: keep it on the site, or remove it.
 *
 * Open the page straight from disk, decide, press "Download decisions",
 * then apply them with:
 *   npm run audio:apply-review -- ~/Downloads/audio-decisions.json
 *
 * Usage: `npm run audio:review-page`
 */

import fs from "node:fs";
import path from "node:path";

import { audioManifestKey } from "../src/lib/audio-keys";
import { getSiteContent } from "../src/lib/content";
import { getLevelTwoVocabularyEntries } from "../src/lib/vocabulary-bank";

const ROOT = path.resolve(__dirname, "..");
const read = <T>(file: string): T =>
  JSON.parse(fs.readFileSync(path.join(ROOT, file), "utf8")) as T;

interface Asr {
  text: string;
  logprob: number;
}

const manifest = read<{
  entries: Record<string, { source: string; author?: string; title: string }>;
}>("content/audio-manifest.json");
const local = read<{ entries: Record<string, string> }>("content/audio-local.json");
const review = read<{
  removed: Record<string, string>;
  readings: Record<string, { forms: string[]; note?: string }>;
  verified: string[];
}>("content/audio-review.json");
const asr = read<Record<string, Asr>>("content/audio-asr.json");

/** Letters only, with spelling variants folded, for comparing what was
 *  heard against what was expected. */
function letters(s: string): string {
  return audioManifestKey(s)
    .replace(/[أإآٱ]/g, "ا")
    .replace(/ة/g, "ه")
    .replace(/ى/g, "ي")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ي")
    .replace(/[^ء-ي]/g, "");
}

/** The spoken parts of a manifest key: "١ - محرم" → محرم, "رب / أرباب" → both. */
function expectedParts(key: string): string[] {
  const body = key.replace(/^[\d٠-٩]+\s*-\s*/, "");
  return body.split(/\s*\/\s*/).filter(Boolean);
}

/** 1 for identical strings, 0 for nothing in common (edit-distance ratio). */
function similarity(a: string, b: string): number {
  if (!a || !b) return 0;
  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const row = [i];
    for (let j = 1; j <= b.length; j++) {
      row[j] = Math.min(prev[j] + 1, row[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    prev = row;
  }
  return 1 - prev[b.length] / Math.max(a.length, b.length);
}

// Whisper spells isolated words phonetically (زوبدا for زبدة, سابون for
// صابون); at 0.6+ it heard the right word. Below that it is guessing, or the
// recording says something else, so a person listens.
const HEARD_THRESHOLD = 0.6;

function heardCorrectly(key: string, heard: string): boolean {
  const h = letters(heard);
  return expectedParts(key).some((part) => {
    const p = letters(part);
    return Math.max(similarity(h, p), similarity(h, `ال${p}`)) >= HEARD_THRESHOLD;
  });
}

// What each recording is used for on the site, so the reviewer knows which
// word they should be hearing.
const meanings = new Map<string, Set<string>>();
function addMeaning(arabic: string | undefined, english: string | undefined, translit?: string) {
  if (!arabic) return;
  const key = audioManifestKey(arabic);
  if (!(key in manifest.entries)) return;
  if (!meanings.has(key)) meanings.set(key, new Set());
  meanings.get(key)!.add(
    [arabic, translit && `(${translit})`, english && `— ${english}`].filter(Boolean).join(" "),
  );
}
const content = getSiteContent();
for (const v of content.vocab) addMeaning(v.arabic, v.english, v.pronunciation);
for (const v of getLevelTwoVocabularyEntries()) addMeaning(v.arabic, v.english, v.pronunciation);

interface Row {
  key: string;
  url: string;
  heard: string;
  uses: string[];
  source: string;
  author: string;
}

const rows: Row[] = [];
for (const [key, file] of Object.entries(local.entries)) {
  // Decided already: removed, kept by ear or by a confident second
  // recognition pass, or pinned to the one reading it says.
  if (key in review.removed || review.verified.includes(key) || key in review.readings) continue;
  const heard = asr[key]?.text ?? "";
  if (heardCorrectly(key, heard)) continue;
  const entry = manifest.entries[key];
  rows.push({
    key,
    url: `public${file}`,
    heard,
    uses: [...(meanings.get(key) ?? [])].slice(0, 6),
    source: entry.source === "lingualibre" ? "Lingua Libre" : "Wikimedia Commons (older)",
    author: entry.author ?? "unknown",
  });
}

const html = `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Audio review — ${rows.length} recordings</title>
<style>
  :root { color-scheme: light dark; --line: #8884; --ok: #1a7f4b; --bad: #b42318; }
  body { font: 15px/1.5 system-ui, sans-serif; max-width: 860px; margin: 2rem auto; padding: 0 1rem; }
  h1 { font-size: 1.3rem; margin: 0 0 .25rem; }
  p.lead { color: #888; margin: 0 0 1.5rem; }
  .bar { position: sticky; top: 0; background: Canvas; padding: .75rem 0; border-bottom: 1px solid var(--line); display: flex; gap: .75rem; align-items: center; z-index: 1; }
  .bar .count { margin-right: auto; font-variant-numeric: tabular-nums; }
  .row { display: grid; grid-template-columns: 1fr auto; gap: .5rem 1rem; padding: 1rem 0; border-bottom: 1px solid var(--line); }
  .row.keep { box-shadow: inset 4px 0 var(--ok); padding-left: .75rem; }
  .row.remove { box-shadow: inset 4px 0 var(--bad); padding-left: .75rem; opacity: .6; }
  .word { font-size: 2rem; line-height: 1.2; font-family: "Amiri", "Geeza Pro", serif; }
  .meta { color: #888; font-size: .85rem; }
  .uses { margin: .25rem 0 0; padding-left: 1.1rem; font-size: .9rem; }
  .uses li { direction: ltr; }
  .actions { display: flex; flex-direction: column; gap: .4rem; align-items: stretch; min-width: 9rem; }
  button { font: inherit; padding: .45rem .8rem; border-radius: 8px; border: 1px solid var(--line); background: Canvas; cursor: pointer; }
  button.primary { background: #2563eb; color: white; border-color: #2563eb; }
  .row.keep .k, .row.remove .r { outline: 2px solid currentColor; font-weight: 600; }
  .k { color: var(--ok); } .r { color: var(--bad); }
  audio { width: 100%; height: 36px; }
  kbd { border: 1px solid var(--line); border-radius: 4px; padding: 0 .3rem; font-size: .8rem; }
</style>
</head>
<body>
<h1>Pronunciation review</h1>
<p class="lead">${rows.length} recordings that automatic checks couldn't confirm. Each recording should say the big word shown. Listen: if it clearly says that word, <b>Keep on site</b>; if it says something else, is unclear or sounds bad, <b>Remove from site</b> (the word then just has no audio). Your choices are saved in this browser as you go. Keys: <kbd>Space</kbd> play · <kbd>K</kbd> keep · <kbd>R</kbd> remove (moves on to the next one).</p>
<div class="bar"><span class="count" id="count"></span><button class="primary" id="download">Download decisions</button></div>
<div id="list"></div>
<script>
const ROWS = ${JSON.stringify(rows)};
const STORE = "audio-review-decisions";
const decisions = JSON.parse(localStorage.getItem(STORE) || "{}");
const list = document.getElementById("list");
let focus = 0;
function esc(s) { return s.replace(/[&<>"]/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c])); }
ROWS.forEach((r, i) => {
  const el = document.createElement("div");
  el.className = "row"; el.dataset.i = i;
  el.innerHTML = '<div><div class="word" dir="rtl">' + esc(r.key) + '</div>' +
    '<div class="meta">Should say this word. (Speech recognition heard: <span dir="rtl">' + esc(r.heard || "nothing") + '</span>)</div>' +
    (r.uses.length ? '<ul class="uses">' + r.uses.map(u => '<li>' + esc(u) + '</li>').join("") + '</ul>' : "") +
    '<div class="meta">' + esc(r.source) + ' · ' + esc(r.author) + '</div>' +
    '<audio controls preload="none" src="' + esc(r.url) + '"></audio></div>' +
    '<div class="actions"><button class="k">Keep on site</button><button class="r">Remove from site</button></div>';
  el.querySelector(".k").onclick = () => decide(i, "keep");
  el.querySelector(".r").onclick = () => decide(i, "remove");
  el.querySelector("audio").onplay = () => { focus = i; };
  list.appendChild(el);
});
function render() {
  document.querySelectorAll(".row").forEach(el => {
    const d = decisions[ROWS[el.dataset.i].key];
    el.classList.toggle("keep", d === "keep");
    el.classList.toggle("remove", d === "remove");
  });
  const done = ROWS.filter(r => decisions[r.key]).length;
  document.getElementById("count").textContent = done + " / " + ROWS.length + " decided";
}
function decide(i, d) {
  decisions[ROWS[i].key] = d;
  localStorage.setItem(STORE, JSON.stringify(decisions));
  render();
}
function play(i) {
  document.querySelectorAll("audio").forEach(a => a.pause());
  const row = list.children[i]; if (!row) return;
  row.scrollIntoView({ block: "center", behavior: "smooth" });
  const a = row.querySelector("audio"); a.currentTime = 0; a.play();
}
document.addEventListener("keydown", e => {
  if (e.target.tagName === "BUTTON" && e.key === " ") e.preventDefault();
  if (e.key === " ") { e.preventDefault(); play(focus); }
  if (e.key === "k" || e.key === "r") {
    decide(focus, e.key === "k" ? "keep" : "remove");
    focus = Math.min(focus + 1, ROWS.length - 1); play(focus);
  }
});
document.getElementById("download").onclick = () => {
  const out = { version: 1, decidedAt: new Date().toISOString(), decisions };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(out, null, 2)], { type: "application/json" }));
  a.download = "audio-decisions.json"; a.click();
};
render();
</script>
</body>
</html>
`;

fs.writeFileSync(path.join(ROOT, "audio-review.html"), html);
console.log(`Wrote audio-review.html with ${rows.length} recordings to review.`);
