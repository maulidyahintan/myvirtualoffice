import { describe, expect, it } from 'vitest';
import { MAX_VERSE_STARS, memorizationCheer, verseProgressLabel, verseStars } from './memorizationProgress';

describe('verseStars', () => {
  it('fills the stars of verses already read and marks the current one', () => {
    expect(verseStars(5, 3)).toEqual(['done', 'done', 'current', 'todo', 'todo']);
  });

  it('leaves every star to do on the basmalah', () => {
    expect(verseStars(3, 0)).toEqual(['todo', 'todo', 'todo']);
  });

  it('shows no stars when there are too many verses to read them', () => {
    expect(verseStars(MAX_VERSE_STARS + 1, 2)).toEqual([]);
    expect(verseStars(0, 0)).toEqual([]);
  });
});

describe('verseProgressLabel', () => {
  it('names the verse position, or the basmalah', () => {
    expect(verseProgressLabel(5, 2)).toBe('Ayat 2 dari 5');
    expect(verseProgressLabel(5, 0)).toBe('Basmalah');
  });
});

describe('memorizationCheer', () => {
  it('cheers the child with the surah and the number of verses', () => {
    expect(memorizationCheer('Al-Ikhlas', 4)).toEqual({ title: 'Hore, Adik hebat!', subtitle: '4 ayat Surat Al-Ikhlas sudah selesai' });
  });
});
