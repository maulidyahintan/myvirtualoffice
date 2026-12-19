import { describe, expect, it } from 'vitest';
import { hadithGradeProblems, isGradedHadith, isHadithSource, isQuranSource, quranProblems } from './dalil.ts';

describe('isQuranSource', () => {
  it('recognises a verse reference, also after a tafsir name', () => {
    expect(isQuranSource('QS. Al-Hijr: 97–98')).toBe(true);
    expect(isQuranSource('Tafsir Ibnu Katsir, QS. Al-Fajr: 27')).toBe(true);
    expect(isQuranSource('HR. Bukhari no. 6412')).toBe(false);
    expect(isQuranSource(undefined)).toBe(false);
  });
});

describe('isGradedHadith', () => {
  it('accepts Bukhari, Muslim, and hadith graded shahih or hasan', () => {
    expect(isGradedHadith('HR. Bukhari no. 6412')).toBe(true);
    expect(isGradedHadith('HR. Muslim no. 2721')).toBe(true);
    expect(isGradedHadith('HR. Tirmidzi no. 3505, dishahihkan Al-Albani')).toBe(true);
    expect(isGradedHadith('HR. At-Tirmidzi no. 2517, hasan')).toBe(true);
  });

  it('refuses a hadith outside Bukhari and Muslim without a grade', () => {
    expect(isGradedHadith('HR. Abu Dawud no. 5090 (Kitab al-Adab); juga diriwayatkan Ahmad')).toBe(false);
    expect(isGradedHadith('HR. Tirmidzi no. 2516')).toBe(false);
  });
});

describe('hadithGradeProblems', () => {
  it('names each ungraded hadith once and ignores verses', () => {
    const problems = hadithGradeProblems(['QS. Yusuf: 18', 'HR. Tirmidzi no. 2516', 'HR. Tirmidzi no. 2516', 'HR. Bukhari no. 1']);
    expect(problems).toHaveLength(1);
    expect(problems[0]).toContain('HR. Tirmidzi no. 2516');
    expect(isHadithSource('QS. Yusuf: 18')).toBe(false);
  });
});

describe('quranProblems', () => {
  it('asks for a verse when a post rests on hadith alone', () => {
    expect(quranProblems(['HR. Bukhari no. 6412'])).toHaveLength(1);
    expect(quranProblems(['HR. Bukhari no. 6412', 'QS. Al-Ashr: 1–3'])).toEqual([]);
  });
});
