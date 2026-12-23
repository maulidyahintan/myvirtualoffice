import { describe, expect, it } from 'vitest';
import { arabicFontSize, prayerCardLayout } from './arabicText';

describe('arabicFontSize', () => {
  it('uses big letters for a short phrase', () => {
    expect(arabicFontSize('بِسْمِ اللَّهِ', false)).toBe(104);
  });

  it('shrinks the letters as the text gets longer', () => {
    expect(arabicFontSize('ا'.repeat(100), false)).toBe(72);
    expect(arabicFontSize('ا'.repeat(400), false)).toBe(50);
  });

  it('uses smaller letters on a portrait video', () => {
    expect(arabicFontSize('ا'.repeat(400), true)).toBe(41);
  });
});

describe('prayerCardLayout', () => {
  const prayer = { arabic: 'بِسْمِ اللَّهِ', latin: 'Bismillah', meaning: 'Dengan nama Allah' };

  it('shows the Arabic, latin and meaning at the fixed size for a short prayer', () => {
    expect(prayerCardLayout(prayer, false)).toEqual({ arabicSizePx: 76, showsLatin: true, showsMeaning: true, meaningSizePx: 40 });
  });

  it('shows only the Arabic, sized to its length, for a long recitation', () => {
    expect(prayerCardLayout({ ...prayer, arabic: 'ا'.repeat(400), arabicOnly: true }, false)).toMatchObject({ arabicSizePx: 50, showsLatin: false, showsMeaning: false });
  });

  it('shows the Arabic and its meaning without the latin for a recited verse, shrinking a long verse and meaning', () => {
    const verse = { ...prayer, arabic: 'ا'.repeat(200), meaning: 'a'.repeat(250), withoutLatin: true };
    expect(prayerCardLayout(verse, false)).toEqual({ arabicSizePx: 60, showsLatin: false, showsMeaning: true, meaningSizePx: 32 });
    expect(prayerCardLayout({ ...verse, arabic: 'بِسْمِ اللَّهِ' }, true).arabicSizePx).toBe(64);
  });
});
