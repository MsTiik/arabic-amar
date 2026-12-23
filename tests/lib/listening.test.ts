import { describe, expect, test } from "vitest";

import heard from "../../content/audio-asr.json";
import clear from "../../content/audio-listening.json";
import manifest from "../../content/audio-manifest.json";
import review from "../../content/audio-review.json";
import { type AudioReview, getAudioForWord, isClearRecording } from "../../src/lib/audio";
import { audioManifestKey } from "../../src/lib/audio-keys";
import { getSiteContent } from "../../src/lib/content";
import { listeningWords, makeListeningDeck, makeMultipleChoiceDeck } from "../../src/lib/exercises";
import { findClearRecordings } from "../../src/lib/listening";
import { withListening } from "../../src/lib/todays-session";
import { defaultProgress } from "../../src/lib/progress";
import { getStudyContent } from "../../src/lib/study-cards";
import { teachFirst } from "../../src/lib/teach-first";

const { vocab } = getStudyContent(getSiteContent());
const deck = (seed: number) => makeListeningDeck(vocab, vocab, { id: "d", title: "t" }, seed);

describe("listening questions", () => {
  test("the list of clear recordings is up to date (npm run audio:listening)", () => {
    expect(clear).toEqual(findClearRecordings(Object.keys(manifest.entries), review as AudioReview, heard));
  });

  test("offers plenty of words, each with a clear human recording", () => {
    const { questions } = deck(0);
    expect(questions.length).toBeGreaterThan(250);
    expect(questions.map((q) => q.wordId)).toEqual(listeningWords(vocab).map((w) => w.id));
    for (const q of questions) expect(isClearRecording(q.audioArabic!), q.id).toBe(true);
  });

  test("shows no Arabic or transliteration before the answer", () => {
    for (const q of deck(0).questions) {
      expect(q.promptArabic).toBeUndefined();
      expect(q.promptHint).toBeUndefined();
      expect(q.options!.every((o) => !o.isArabic && !o.translit), q.id).toBe(true);
    }
  });

  test("has four different meanings and exactly one right answer, whatever the day", () => {
    const byId = new Map(vocab.map((w) => [w.id, w]));
    for (const seed of [0, 1, 2, 3]) {
      for (const q of deck(seed).questions) {
        expect(new Set(q.options!.map((o) => o.text)).size, q.id).toBe(4);
        expect(new Set(q.options!.map((o) => o.id)).size, q.id).toBe(4);
        expect(q.options!.find((o) => o.id === q.correctAnswerId)?.text).toBe(q.answerWord!.english);
        const url = getAudioForWord(q.audioArabic!)!.url;
        for (const o of q.options!.filter((o) => o.id !== q.correctAnswerId)) {
          const other = byId.get(o.id.replace(/^opt-/, ""))!;
          expect(getAudioForWord(other.arabic)?.url, `${q.id} sounds like ${o.text}`).not.toBe(url);
        }
      }
    }
  });

  test("leaves out words whose recording is shared with a different word", () => {
    const you = vocab.filter((w) => /^you \((m|f)\.\)$/.test(w.english));
    expect(you).toHaveLength(2);
    const asked = new Set(deck(0).questions.map((q) => q.wordId));
    for (const word of you) expect(asked.has(word.id)).toBe(false);
  });

  test("a new word is met with the recording it will be asked by", () => {
    const [q] = deck(0).questions.filter((q) => q.audioArabic!.includes(" / "));
    const [intro] = teachFirst([q], vocab, defaultProgress());
    expect(intro).toMatchObject({ intro: true, audioArabic: q.audioArabic, showAudio: true });
  });

  test("today's session asks two met words by ear, never a new one", () => {
    const words = listeningWords(vocab).slice(0, 6);
    const quiz = makeMultipleChoiceDeck(words, vocab, "ar-to-en", { id: "d", title: "t" });
    expect(withListening(quiz, vocab, defaultProgress())).toEqual(quiz);
    const progress = defaultProgress();
    for (const w of words.slice(2)) {
      progress.words[w.id] = { attempts: 1, correct: 1, streak: 1, mastery: 1, lastSeen: "", nextDue: "" };
    }
    const mixed = withListening(quiz, vocab, progress).questions;
    expect(mixed.map((q) => q.wordId)).toEqual(quiz.questions.map((q) => q.wordId));
    const byEar = mixed.filter((q) => q.kind === "listening").map((q) => q.wordId);
    expect(byEar).toEqual([words[2].id, words[3].id]);
  });

  test("the two months recorded only as “the second” stay silent", () => {
    for (const key of ["٤ - ربيع الآخر / الثاني", "٦ - جمادى الآخرة / الثانية"]) {
      const month = vocab.find((w) => audioManifestKey(w.arabic) === key)!;
      expect(getAudioForWord(month.arabic), month.arabic).toBeUndefined();
    }
  });
});
