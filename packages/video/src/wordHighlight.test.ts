import { describe, expect, it } from 'vitest';
import { currentWordIndex, SPOKEN_SHARE_OF_READING, verseWords, wordStartShares } from './wordHighlight';

describe('wordStartShares', () => {
  it('gives longer words a longer share of the reading', () => {
    const starts = wordStartShares(['a', 'bbbbbbb', 'c']);
    expect(starts[0]).toBe(0);
    expect(starts[2] - starts[1]).toBeGreaterThan(starts[1] - starts[0]);
    expect(starts[2]).toBeLessThan(SPOKEN_SHARE_OF_READING);
  });
});

describe('currentWordIndex', () => {
  const words = ['Qul', 'huwallāhu', 'aḥad(un).'];

  it('follows the reading from the first word to the last', () => {
    expect(currentWordIndex(words, 0)).toBe(0);
    expect(currentWordIndex(words, 0.5)).toBe(1);
    expect(currentWordIndex(words, 1)).toBe(2);
  });

  it('lights nothing before the reading or without words', () => {
    expect(currentWordIndex(words, -0.1)).toBe(-1);
    expect(currentWordIndex([], 0.5)).toBe(-1);
  });
});

describe('verseWords', () => {
  it('splits a line on any spacing', () => {
    expect(verseWords(' قُلْ  هُوَ اللّٰهُ ')).toEqual(['قُلْ', 'هُوَ', 'اللّٰهُ']);
  });
});
