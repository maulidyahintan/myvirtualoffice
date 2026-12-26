import { describe, expect, it } from 'vitest';
import type { JourneySlide } from './journey.ts';
import { citations, isCrowdedSlide, missingQuotes, quoteProblems, splitCrowdedSlides, withQuoteSlides } from './journeyQuotes.ts';

const HADITH = 'HR. Bukhari no. 5409 dan Muslim no. 2064, dari Abu Hurairah';

describe('citations', () => {
  it('reads a hadith with its books and numbers', () => {
    expect(citations(HADITH)).toEqual([{ kind: 'hadith', label: HADITH, references: [{ book: 'bukhari', number: 5409 }, { book: 'muslim', number: 2064 }] }]);
    expect(citations('HR. Abu Dawud no. 1521 dan At-Tirmidzi no. 406, hasan')[0]).toMatchObject({ references: [{ book: 'abudawud', number: 1521 }, { book: 'tirmidhi', number: 406 }] });
  });

  it('reads a verse passage but not a commentary on one', () => {
    expect(citations('QS. Maryam: 27–28; Tafsir Ibnu Katsir, QS. Maryam: 26')).toEqual([{ kind: 'verse', label: 'QS. Maryam: 27–28', surah: 19, verses: [27, 28] }]);
    expect(citations(undefined)).toEqual([]);
  });

  it('keeps a hadith from a book without a known text', () => {
    expect(citations('HR. Ahmad no. 11133, shahih')).toEqual([{ kind: 'hadith', label: 'HR. Ahmad no. 11133, shahih', references: [] }]);
  });
});

describe('missingQuotes', () => {
  it('finds each passage named without its text once, where it is named first', () => {
    const parts = [{ source: HADITH }, { source: 'HR. Muslim no. 2064' }, { source: 'QS. Maryam: 23' }];
    expect(missingQuotes(parts).map((m) => m.index)).toEqual([0, 2]);
  });

  it('is content when the same passage is quoted anywhere', () => {
    expect(missingQuotes([{ source: 'QS. Maryam: 23–26' }, { arabic: 'وَهُزِّي', source: 'QS. Maryam: 25' }])).toEqual([]);
  });

  it('asks one quote of a beat that names several passages', () => {
    expect(missingQuotes([{ source: `QS. Maryam: 23; ${HADITH}` }])).toHaveLength(1);
  });

  it('tells the writer which beat and slide to complete', () => {
    const problems = quoteProblems({ beats: [{ source: HADITH }], slides: [{ source: 'HR. Muslim no. 2734' }] });
    expect(problems[0]).toContain('Beat 1 hanya menyebut');
    expect(problems[1]).toContain('Slide 1 hanya menyebut "HR. Muslim no. 2734"');
  });
});

const cover: JourneySlide = { kind: 'cover', body: 'Hook' };
const told: JourneySlide = { kind: 'body', body: 'Nabi tidak pernah mencela makanan.', source: HADITH };

describe('withQuoteSlides', () => {
  const quote = { index: 1, citation: citations(HADITH)[0], arabic: 'مَا عَابَ', translation: 'Tidak pernah mencela' };

  it('puts the quote on its own slide before the one that tells it', () => {
    expect(withQuoteSlides([cover, told], [quote], 10)).toEqual([cover, { kind: 'verse', title: 'Bunyi haditsnya', arabic: 'مَا عَابَ', body: 'Tidak pernah mencela', source: HADITH }, told]);
  });

  it('puts the Arabic on the slide itself when the carousel is full', () => {
    expect(withQuoteSlides([cover, told], [quote], 2)).toEqual([cover, { ...told, arabic: 'مَا عَابَ' }]);
  });
});

describe('splitCrowdedSlides', () => {
  const long: JourneySlide = { kind: 'verse', title: 'An-Nur: 22', arabic: 'كلمة '.repeat(40).trim(), body: 'kata '.repeat(60).trim(), source: 'QS. An-Nur: 22' };

  it('shows a long quote first and its meaning on the next slide, both with the source', () => {
    expect(isCrowdedSlide(long)).toBe(true);
    const [arabic, meaning] = splitCrowdedSlides([long], 10);
    expect(arabic).toMatchObject({ arabic: long.arabic, body: '', source: long.source });
    expect(meaning).toMatchObject({ title: 'An-Nur: 22 · artinya', body: long.body, source: long.source });
    expect(meaning.arabic).toBeUndefined();
  });

  it('leaves short quotes, plain slides and a full carousel as they are', () => {
    const short: JourneySlide = { kind: 'verse', arabic: 'حَسْبِيَ اللَّهُ', body: 'Cukuplah Allah bagiku.' };
    expect(splitCrowdedSlides([cover, short], 10)).toEqual([cover, short]);
    expect(splitCrowdedSlides([long], 1)).toEqual([long]);
  });
});
