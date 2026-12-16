import { describe, expect, it } from 'vitest';
import { HOOK_MAX_WORDS, memorizationHook, memorizationShortHook, shortVerseTo, tidyHook } from './shortsHook.ts';
import type { Episode, Idea } from './types.ts';

describe('tidyHook', () => {
  it('returns undefined for an empty or missing hook', () => {
    expect(tidyHook()).toBeUndefined();
    expect(tidyHook('   ')).toBeUndefined();
  });

  it('collapses spaces and keeps a short hook as it is', () => {
    expect(tidyHook('  Ayat  ini menjaga   kita! ')).toBe('Ayat ini menjaga kita!');
  });

  it('cuts a long hook to the word limit', () => {
    const long = Array.from({ length: HOOK_MAX_WORDS + 4 }, (_, i) => `kata${i}`).join(' ');
    expect(tidyHook(long)?.split(' ')).toHaveLength(HOOK_MAX_WORDS);
  });
});

describe('memorizationHook', () => {
  it('names the verse range', () => {
    expect(memorizationHook('Al-Mulk', 1, 3)).toBe('Hafal Al-Mulk ayat 1–3, yuk!');
  });

  it('names a single verse without a range', () => {
    expect(memorizationHook('Al-Baqarah', 255, 255)).toBe('Hafal Al-Baqarah ayat 255, yuk!');
  });
});

describe('shortVerseTo', () => {
  it('keeps a range of three verses or fewer', () => {
    expect(shortVerseTo(4, 6, 30)).toBe(6);
    expect(shortVerseTo(4, 4, 30)).toBe(4);
  });

  it('cuts a longer range to three verses', () => {
    expect(shortVerseTo(1, 10, 30)).toBe(3);
  });

  it('stays inside the surah', () => {
    expect(shortVerseTo(5, 7, 6)).toBe(6);
  });

  it('never ends before it starts', () => {
    expect(shortVerseTo(5, 2, 30)).toBe(5);
  });
});

describe('memorizationShortHook', () => {
  const memorizationIdea = (extra: Partial<Idea> = {}): Idea => ({
    title: 'Hafalan',
    series: 'hafalan',
    age: '1-10',
    moralMessage: '',
    reason: '',
    references: [],
    type: 'memorization',
    format: 'short',
    memorization: { surah: 67, surahName: 'Al-Mulk', verseFrom: 1, verseTo: 3, repetitions: 2, basmalah: true },
    ...extra,
  });
  const episode = (idea: Idea): Pick<Episode, 'idea' | 'memorization'> => ({ idea });

  it("uses the idea's own hook", () => {
    expect(memorizationShortHook(episode(memorizationIdea({ hook: 'Surat penjaga di alam kubur!' })))).toBe('Surat penjaga di alam kubur!');
  });

  it('falls back to a hook naming the verses', () => {
    expect(memorizationShortHook(episode(memorizationIdea()))).toBe('Hafal Al-Mulk ayat 1–3, yuk!');
  });

  it('gives no hook to a standard memorization video', () => {
    expect(memorizationShortHook(episode(memorizationIdea({ format: 'standard' })))).toBeUndefined();
  });

  it('gives no hook to a story Short', () => {
    expect(memorizationShortHook(episode(memorizationIdea({ type: 'story', hook: 'Hook cerita' })))).toBeUndefined();
  });
});
