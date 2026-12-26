import { describe, expect, it } from 'vitest';
import { QURAN_SURAHS } from '@kantor/shared';
import { filterSurahs, parseSurahEdition, parseSurahFilter } from './surahView';

const surahs = QURAN_SURAHS.map((surah) => ({ surah, episodes: surah.number === 89 || surah.number === 65 ? ['x'] : [] }));
const numbers = (list: { surah: { number: number } }[]) => list.map((s) => s.surah.number);

describe('parseSurahFilter', () => {
  it('reads a known filter and falls back to every surah', () => {
    expect(parseSurahFilter('belum')).toBe('belum');
    expect(parseSurahFilter('apa')).toBe('semua');
    expect(parseSurahFilter(undefined)).toBe('semua');
  });
});

describe('parseSurahEdition', () => {
  it('opens the asbabun nuzul list when asked, else every episode', () => {
    expect(parseSurahEdition('asbab')).toBe('asbab');
    expect(parseSurahEdition(['asbab'])).toBe('dalil');
    expect(parseSurahEdition(undefined)).toBe('dalil');
  });
});

describe('filterSurahs', () => {
  it('shows only the surahs with posts, or only those without', () => {
    expect(numbers(filterSurahs(surahs, 'sudah'))).toEqual([65, 89]);
    expect(filterSurahs(surahs, 'belum')).toHaveLength(112);
    expect(filterSurahs(surahs, 'semua')).toHaveLength(114);
  });

  it('searches by any spelling of the name, or by number', () => {
    expect(numbers(filterSurahs(surahs, 'semua', 'ath-thalaq'))).toEqual([65]);
    expect(numbers(filterSurahs(surahs, 'semua', 'fajr'))).toEqual([89]);
    expect(numbers(filterSurahs(surahs, 'semua', '112'))).toEqual([112]);
    expect(filterSurahs(surahs, 'belum', 'fajr')).toEqual([]);
  });
});
