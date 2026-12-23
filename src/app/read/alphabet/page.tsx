import { pageMeta } from "@/lib/page-meta";
import Link from "next/link";

import { ArabicText } from "@/components/arabic-text";
import { FoundationsBadge } from "@/components/foundations-badge";
import { LetterSpeakerButton } from "@/components/letter-speaker-button";
import {
  ALPHABET,
  ALPHABET_EXTRAS,
  NON_CONNECTORS,
  type AlphabetExtra,
} from "@/data/foundations";

export const metadata = pageMeta(
  "/read/alphabet",
  "Arabic alphabet · Foundations",
  "The 28 Arabic letters with their names, sounds and the shape each takes at the start, middle and end of a word.",
);

export default function AlphabetPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8 sm:py-10">
      <div className="mb-6">
        <Link
          href="/read"
          className="text-sm text-muted-foreground hover:text-foreground focus-ring"
        >
          ← Back to Foundations
        </Link>
      </div>

      <header className="mb-8">
        <div className="mb-3">
          <FoundationsBadge />
        </div>
        <h1 className="page-title">
          The Arabic alphabet
          <span
            lang="ar"
            dir="rtl"
            className="ml-3 font-arabic text-2xl font-normal text-foreground-soft"
          >
            الحُرُوف العَرَبِيَّة
          </span>
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-muted-foreground">
          There are 28 letters in the Arabic alphabet. Each one has up to four
          positional shapes — how it’s drawn when it stands alone, at the start
          of a word, in the middle, or at the end. Six letters (marked with a
          gold dot) never attach to the letter that follows them.
        </p>
        <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-muted-foreground">
          <LegendDot className="border-accent-gold bg-accent-gold-soft" />
          <span>Non-connecting letter — never joins to the left.</span>
        </div>
      </header>

      <div
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3"
        dir="rtl"
      >
        {ALPHABET.map((letter) => (
          <LetterCard key={letter.order} letter={letter} />
        ))}
        {ALPHABET_EXTRAS.map((extra) => (
          <ExtraCard key={extra.slug} extra={extra} />
        ))}
      </div>

      <footer className="mt-10 surface p-6 text-sm text-muted-foreground">
        <h2 className="mb-2 text-base text-foreground font-display">
          How audio works here
        </h2>
        <p className="mb-1">
          Where a Wikimedia Commons recording exists for a letter name or
          example word, you’ll hear that. Otherwise the button falls back to
          your device’s built-in Arabic text-to-speech voice (quality varies by
          browser and OS). The pronunciation of the <em>letters themselves</em>{" "}
          is best learned from a qualified reciter — these recordings are a
          reference, not a substitute for live instruction.
        </p>
        <p>
          See also:{" "}
          <Link href="/read/connecting-letters" className="text-primary hover:underline">
            Connecting letters
          </Link>
          ,{" "}
          <Link href="/read/harakat" className="text-primary hover:underline">
            Harakāt
          </Link>
          ,{" "}
          <Link href="/read/makharij" className="text-primary hover:underline">
            Makhārij
          </Link>
          .
        </p>
      </footer>
    </div>
  );
}

function LegendDot({ className }: { className: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        className={`inline-block h-3 w-3 rounded-full border ${className}`}
        aria-hidden
      />
    </span>
  );
}

function LetterCard({ letter }: { letter: (typeof ALPHABET)[number] }) {
  const isNonConnector = NON_CONNECTORS.includes(letter.forms.isolated);
  return (
    <article
      className="flex flex-col gap-3 surface p-5"
      aria-label={`Letter ${letter.name}`}
      dir="ltr"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-background-soft text-xs font-semibold text-foreground-soft tabular-nums">
              {letter.order}
            </span>
            <ArabicText
              variant="display"
              as="span"
              className="text-2xl font-medium"
            >
              {letter.nameArabic}
            </ArabicText>
          </div>
          <div className="mt-1 text-sm text-foreground">
            <span className="italic">{letter.name}</span>
            <span className="ml-2 text-xs text-muted-foreground">
              {letter.ipa}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {isNonConnector ? (
            <span
              className="chip inline-flex gap-1 border border-accent-gold/50 bg-accent-gold-soft text-foreground"
              title="This letter never attaches to the letter that follows it."
            >
              <span className="inline-block h-1.5 w-1.5 rounded-full bg-accent-gold" />
              Non-connector
            </span>
          ) : null}
          <LetterSpeakerButton
            text={letter.nameArabic}
            ariaLabel={`Play pronunciation of ${letter.name}`}
            size="md"
          />
        </div>
      </header>

      <section aria-label="Positional forms" className="rounded-[10px] bg-background-soft p-3">
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Isolated · Initial · Medial · Final
        </div>
        <div
          className="grid grid-cols-4 items-end gap-1 text-center"
          lang="ar"
        >
          {(["isolated", "initial", "medial", "final"] as const).map((form) => (
            <FormCell
              key={form}
              glyph={letter.forms[form]}
              faded={isNonConnector && (form === "initial" || form === "medial")}
              emphasized={form === "isolated"}
            />
          ))}
        </div>
        <div className="mt-1 grid grid-cols-4 gap-1 text-center text-xs uppercase tracking-wider text-muted-foreground">
          <span>Iso</span>
          <span>Init</span>
          <span>Med</span>
          <span>Fin</span>
        </div>
      </section>

      <p className="text-xs text-muted-foreground">{letter.pronunciationHint}</p>

      <div className="flex items-center justify-between gap-3 tile px-3 py-2">
        <div>
          <ArabicText variant="display" as="span" className="text-xl">
            {letter.example.arabic}
          </ArabicText>
          <span className="ml-2 text-xs italic text-foreground-soft">
            {letter.example.translit}
          </span>
          <span className="ml-2 text-xs text-muted-foreground">
            — {letter.example.gloss}
          </span>
        </div>
        <LetterSpeakerButton
          text={letter.example.arabic}
          ariaLabel={`Play pronunciation of ${letter.example.translit}`}
          size="sm"
        />
      </div>
    </article>
  );
}

function FormCell({
  glyph,
  faded,
  emphasized,
}: {
  glyph: string;
  faded: boolean;
  emphasized?: boolean;
}) {
  return (
    <div
      className={`rounded-md border px-1 font-arabic-display ${
        emphasized
          ? "border-primary/30 bg-primary/5 py-3 text-4xl font-semibold"
          : "border-hairline bg-card py-2 text-2xl"
      } ${faded ? "text-foreground-soft" : "text-foreground"}`}
    >
      {glyph}
    </div>
  );
}

function ExtraCard({ extra }: { extra: AlphabetExtra }) {
  return (
    <article
      className="surface flex flex-col gap-3 border-l-4 border-l-accent-gold p-5"
      aria-label={extra.name}
      dir="ltr"
    >
      <header className="flex items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span
              className="chip border border-accent-gold/60 bg-accent-gold-soft text-foreground"
              title="Not one of the 28 letters"
            >
              {extra.tag}
            </span>
            <ArabicText
              variant="display"
              as="span"
              className="text-2xl font-medium"
            >
              {extra.nameArabic}
            </ArabicText>
          </div>
          <div className="mt-1 text-sm text-foreground">
            <span className="italic">{extra.name}</span>
            <span className="ml-2 text-xs text-muted-foreground">
              {extra.ipa}
            </span>
          </div>
        </div>
        <LetterSpeakerButton
          text={extra.example.arabic}
          ariaLabel={`Play example ${extra.example.translit}`}
          size="md"
        />
      </header>

      <section
        aria-label="Positional forms"
        className="tile p-3"
      >
        <div className="mb-1.5 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
          Isolated · Initial · Medial · Final
        </div>
        <div
          className="grid grid-cols-4 items-end gap-1 text-center"
          lang="ar"
        >
          {(["isolated", "initial", "medial", "final"] as const).map((form) => (
            <FormCell
              key={form}
              glyph={extra.forms[form]}
              faded={extra.nonConnector && (form === "initial" || form === "medial")}
              emphasized={form === "isolated"}
            />
          ))}
        </div>
        <div className="mt-1 grid grid-cols-4 gap-1 text-center text-xs uppercase tracking-wider text-muted-foreground">
          <span>Iso</span>
          <span>Init</span>
          <span>Med</span>
          <span>Fin</span>
        </div>
      </section>

      <p className="text-xs text-muted-foreground">{extra.pronunciationHint}</p>

      <div className="flex items-center justify-between gap-3 tile px-3 py-2">
        <div>
          <ArabicText variant="display" as="span" className="text-xl">
            {extra.example.arabic}
          </ArabicText>
          <span className="ml-2 text-xs italic text-foreground-soft">
            {extra.example.translit}
          </span>
          <span className="ml-2 text-xs text-muted-foreground">
            — {extra.example.gloss}
          </span>
        </div>
        <LetterSpeakerButton
          text={extra.example.arabic}
          ariaLabel={`Play pronunciation of ${extra.example.translit}`}
          size="sm"
        />
      </div>
    </article>
  );
}
