import { describe, expect, it } from 'vitest';
import { arabicFontSize } from './arabicText';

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
