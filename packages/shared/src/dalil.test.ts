import { describe, expect, it } from 'vitest';
import { evidenceBlockers, hadithGradeProblems, isGradedHadith, isHadithSource, isQuranSource, quranProblems } from './dalil.ts';

describe('isQuranSource', () => {
  it('recognises a verse reference, also after a tafsir name', () => {
    expect(isQuranSource('QS. Al-Hijr: 97–98')).toBe(true);
    expect(isQuranSource('Tafsir Ibnu Katsir, QS. Al-Fajr: 27')).toBe(true);
    expect(isQuranSource('HR. Bukhari no. 6412')).toBe(false);
    expect(isQuranSource(undefined)).toBe(false);
  });
});

describe('isGradedHadith', () => {
  it('accepts Bukhari, Muslim, and hadith graded sahih', () => {
    expect(isGradedHadith('HR. Bukhari no. 6412')).toBe(true);
    expect(isGradedHadith('HR. Muslim no. 2721')).toBe(true);
    expect(isGradedHadith('HR. Tirmidzi no. 3505, dishahihkan Al-Albani')).toBe(true);
    expect(isGradedHadith('HR. Tirmidzi no. 2516, hasan shahih')).toBe(true);
    expect(isGradedHadith('HR. Tirmidzi no. 2140, hasan menurut Tirmidzi, dishahihkan Al-Albani')).toBe(true);
  });

  it('refuses a hadith that is only hasan, also when the book it is graded in is called Sahih', () => {
    expect(isGradedHadith('HR. At-Tirmidzi no. 2517, hasan')).toBe(false);
    expect(isGradedHadith('HR. Ibnu Majah no. 3803, dihasankan Al-Albani dalam Shahih Ibnu Majah')).toBe(false);
    expect(isGradedHadith('HR. Abu Dawud no. 4023, hasan (Shahih Sunan Abi Dawud)')).toBe(false);
    expect(isGradedHadith("HR. al-Bukhari dalam al-Adab al-Mufrad no. 594; dihasankan al-Albani (Shahih al-Adab al-Mufrad no. 462)")).toBe(false);
    expect(isGradedHadith("HR. Ahmad no. 11133, dishahihkan Al-Albani (Shahih Al-Adab Al-Mufrad no. 547)")).toBe(true);
  });

  it('refuses a hadith outside Bukhari and Muslim without a grade', () => {
    expect(isGradedHadith('HR. Abu Dawud no. 5090 (Kitab al-Adab); juga diriwayatkan Ahmad')).toBe(false);
    expect(isGradedHadith('HR. Tirmidzi no. 2516')).toBe(false);
  });
});

describe('weak or disputed evidence', () => {
  it('refuses a hadith someone calls weak, even beside another grade or a well-known name', () => {
    expect(isGradedHadith("HR. Tirmidzi no. 1, hasan; didha'ifkan Al-Albani")).toBe(false);
    expect(isGradedHadith('HR. Abu Dawud no. 2, tidak shahih')).toBe(false);
    expect(isGradedHadith('HR. Al-Baihaqi, mursal')).toBe(false);
  });

  it('asks a grade of a hadith cited without "HR." too', () => {
    expect(hadithGradeProblems(['Diriwayatkan oleh Ahmad no. 5'])).toHaveLength(1);
  });

  it('holds a script back for an ungraded hadith or anything the reviewer doubts', () => {
    expect(evidenceBlockers(['QS. Yusuf: 18', 'HR. Bukhari no. 1'], { doubtfulEvidence: [] })).toEqual([]);
    expect(evidenceBlockers(['HR. Tirmidzi no. 2516'])).toHaveLength(1);
    expect(evidenceBlockers(['QS. Yusuf: 18'], { doubtfulEvidence: ['kisah tanpa sanad'] })).toEqual(['Diragukan reviewer: kisah tanpa sanad']);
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
