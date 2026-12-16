import { describe, expect, it } from 'vitest';
import { ideaFromResearch, type ResearchIdea } from './researchIdeas.ts';

const base: ResearchIdea = {
  title: 'Ide',
  series: 'kenapa-ya',
  age: '4-6',
  moralMessage: 'Pesan',
  format: 'short',
  reason: 'Data',
  references: [],
};

describe('ideaFromResearch', () => {
  it('keeps a story Short and its tidied hook', () => {
    expect(ideaFromResearch({ ...base, hook: '  Kenapa  kucing   tidak boleh dipukul? ' })).toEqual({
      ...base,
      hook: 'Kenapa kucing tidak boleh dipukul?',
    });
  });

  it('drops the hook of a standard video', () => {
    expect(ideaFromResearch({ ...base, format: 'standard', hook: 'Hook' })).toEqual({ ...base, format: 'standard' });
  });

  it('turns a memorization idea into a Hafalan Short', () => {
    const idea = ideaFromResearch({
      ...base,
      format: 'standard',
      hook: 'Ayat penjaga di alam kubur!',
      memorization: { surah: 67, surahName: 'Al-Mulk', verseFrom: 1, verseTo: 3, repetitions: 2 },
    });
    expect(idea).toMatchObject({
      series: 'hafalan',
      format: 'short',
      type: 'memorization',
      hook: 'Ayat penjaga di alam kubur!',
      memorization: { surah: 67, surahName: 'Al-Mulk', verseFrom: 1, verseTo: 3, repetitions: 2, basmalah: true },
    });
  });

  it('cuts a memorization idea to three verses', () => {
    const idea = ideaFromResearch({ ...base, memorization: { surah: 67, surahName: 'Al-Mulk', verseFrom: 4, verseTo: 12, repetitions: 1 } });
    expect(idea.memorization).toMatchObject({ verseFrom: 4, verseTo: 6 });
  });

  it('reads no separate basmalah mid-surah or in Al-Fatihah', () => {
    const mid = ideaFromResearch({ ...base, memorization: { surah: 2, surahName: 'Al-Baqarah', verseFrom: 255, verseTo: 255, repetitions: 3 } });
    const fatihah = ideaFromResearch({ ...base, memorization: { surah: 1, surahName: 'Al-Fatihah', verseFrom: 1, verseTo: 3, repetitions: 2 } });
    expect(mid.memorization?.basmalah).toBe(false);
    expect(fatihah.memorization?.basmalah).toBe(false);
  });
});
