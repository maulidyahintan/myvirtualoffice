// Every verse and hadith a tasnie.journey script cites is shown with its Arabic text and its meaning, not only the
// name of its source. These helpers read the citations out of the "QS. …" / "HR. …" sources, tell which are not
// quoted yet, and lay long quotes out over two carousel slides. Pure, unit-tested; the texts come from
// agents/journeyQuotes.ts.
import { isHadithSource } from './dalil.ts';
import type { JourneyBeat, JourneySlide } from './journey.ts';
import { surahReferences, verseNumbers } from './quranSurahs.ts';

export const HADITH_BOOKS = ['bukhari', 'muslim', 'tirmidhi', 'abudawud', 'ibnmajah', 'nasai'] as const;
export type HadithBook = (typeof HADITH_BOOKS)[number];

export interface HadithReference {
  book: HadithBook;
  number: number;
}

/** One verse passage or hadith a source names; a hadith found in two books has both references. */
export type Citation =
  | { kind: 'verse'; label: string; surah: number; verses: number[] }
  | { kind: 'hadith'; label: string; references: HadithReference[] };

/** An Arabic quote and the meaning of exactly that quote. */
export interface JourneyQuote {
  arabic: string;
  translation: string;
}

const BOOK_NAMES: readonly [RegExp, HadithBook][] = [
  [/bukhari/i, 'bukhari'],
  [/muslim/i, 'muslim'],
  [/tirmi/i, 'tirmidhi'],
  [/da/i, 'abudawud'],
  [/majah/i, 'ibnmajah'],
  [/nasa/i, 'nasai'],
];
const HADITH_REFERENCE = /(Bukhari|Muslim|Tirmi[dz]+i|Abu Da(?:w|')?ud|Ibnu? Majah|Nasa'?i)\s+(?:no\.?\s*)?(\d+)/gi;
/** A commentary explains a verse in its own words: naming it is not quoting the verse. */
const COMMENTARY = /^tafsir\b/i;

function hadithReferences(text: string): HadithReference[] {
  return [...text.matchAll(HADITH_REFERENCE)].flatMap(([, name, number]) => {
    const book = BOOK_NAMES.find(([pattern]) => pattern.test(name))?.[1];
    return book ? [{ book, number: Number(number) }] : [];
  });
}

/** The verses and hadith a source names itself (a commentary on a verse is left out). */
export function citations(source: string | undefined): Citation[] {
  return (source ?? '')
    .split(';')
    .map((part) => part.trim())
    .filter((part) => part && !COMMENTARY.test(part))
    .flatMap((part): Citation[] => {
      const verses = surahReferences(part).flatMap((reference): Citation[] => {
        const numbers = verseNumbers(reference.verses);
        return reference.surah && numbers.length ? [{ kind: 'verse', label: `QS. ${reference.surah.name}: ${reference.verses}`, surah: reference.surah.number, verses: numbers }] : [];
      });
      return isHadithSource(part) ? [...verses, { kind: 'hadith', label: part, references: hadithReferences(part) }] : verses;
    });
}

/** Whether two citations are of the same passage: overlapping verses, or the same hadith in one of its books. */
export function isSameCitation(a: Citation, b: Citation): boolean {
  if (a.kind === 'verse') return b.kind === 'verse' && a.surah === b.surah && a.verses.some((verse) => b.verses.includes(verse));
  if (b.kind === 'verse') return false;
  return a.label === b.label || a.references.some((x) => b.references.some((y) => x.book === y.book && x.number === y.number));
}

export interface MissingQuote {
  /** The beat or slide (0-based) that names the passage first. */
  index: number;
  citation: Citation;
}

/**
 * The passages named without their text, each once, at the beat or slide that names it first. A beat has room for one
 * quote, so a beat naming several passages is done with its first.
 */
export function missingQuotes(parts: readonly { arabic?: string; source?: string }[]): MissingQuote[] {
  const shown = parts.filter((part) => part.arabic?.trim()).flatMap((part) => citations(part.source));
  const missing: MissingQuote[] = [];
  parts.forEach((part, index) => {
    if (part.arabic?.trim()) return;
    const cited = citations(part.source);
    if (!cited.length || cited.some((citation) => shown.some((other) => isSameCitation(citation, other)))) return;
    missing.push({ index, citation: cited[0] });
    shown.push(...cited);
  });
  return missing;
}

/** Problems for the writer and the owner: passages without their text, on the beats and on the carousel. */
export function quoteProblems(script: { beats: readonly Pick<JourneyBeat, 'arabic' | 'source'>[]; slides: readonly Pick<JourneySlide, 'arabic' | 'source'>[] }): string[] {
  const describe = (place: string) => ({ index, citation }: MissingQuote) =>
    `${place} ${index + 1} hanya menyebut "${citation.label}": tampilkan potongan teks Arabnya beserta artinya`;
  return [...missingQuotes(script.beats).map(describe('Beat')), ...missingQuotes(script.slides).map(describe('Slide'))];
}

const QUOTE_SLIDE_TITLE: Record<Citation['kind'], string> = { verse: 'Bunyi ayatnya', hadith: 'Bunyi haditsnya' };

/**
 * The carousel with a slide of its own for each new quote, before the slide that talks about it (after the cover).
 * When the carousel is full, the Arabic goes on the slide itself, whose words already tell its meaning.
 */
export function withQuoteSlides(slides: readonly JourneySlide[], quotes: readonly (MissingQuote & JourneyQuote)[], maxSlides: number): JourneySlide[] {
  let room = maxSlides - slides.length;
  return slides.flatMap((slide, index) => {
    const quote = quotes.find((q) => q.index === index);
    if (!quote) return [slide];
    if (room <= 0) return [{ ...slide, arabic: quote.arabic }];
    room--;
    const quoteSlide: JourneySlide = { kind: 'verse', title: QUOTE_SLIDE_TITLE[quote.citation.kind], arabic: quote.arabic, body: quote.translation, source: quote.citation.label };
    return slide.kind === 'cover' ? [slide, quoteSlide] : [quoteSlide, slide];
  });
}

/** Letters per line and line heights of a slide's words at full size (see slideBlocks in motlab/doodle/lib.js). */
const SLIDE_ARABIC = { lettersPerLine: 46, linePx: 60 };
const SLIDE_BODY = { lettersPerLine: 56, linePx: 43 };
/** Title, source and the gaps between the blocks. */
const SLIDE_FRAME_PX = 170;
/** What fits before the words shrink below about four fifths, where they get hard to read on a phone. */
const SLIDE_READABLE_PX = 560;
const ARABIC_MARKS = /[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g;

/** Whether a slide's Arabic and meaning together would shrink too small to read. */
export function isCrowdedSlide(slide: Pick<JourneySlide, 'arabic' | 'body'>): boolean {
  if (!slide.arabic) return false;
  const arabicLines = Math.ceil(slide.arabic.replace(ARABIC_MARKS, '').length / SLIDE_ARABIC.lettersPerLine);
  const bodyLines = Math.ceil(slide.body.length / SLIDE_BODY.lettersPerLine);
  return arabicLines * SLIDE_ARABIC.linePx + bodyLines * SLIDE_BODY.linePx + SLIDE_FRAME_PX > SLIDE_READABLE_PX;
}

/** The slides as drawn: a crowded quote takes two, the Arabic first and then its meaning, while there is room. */
export function splitCrowdedSlides(slides: readonly JourneySlide[], maxSlides: number): JourneySlide[] {
  let room = maxSlides - slides.length;
  return slides.flatMap((slide) => {
    if (room <= 0 || !isCrowdedSlide(slide)) return [slide];
    room--;
    const { arabic, ...meaning } = slide;
    return [{ ...slide, arabic, body: '' }, { ...meaning, title: slide.title ? `${slide.title} · artinya` : 'Artinya' }];
  });
}
