import { describe, expect, it } from 'vitest';
import { evidenceText, evidencesText } from './evidenceText.ts';
import type { Evidence } from './types.ts';

const verse: Evidence = {
  type: 'ayat',
  arabicText: 'إِنَّ اللَّهَ مَعَ الصَّابِرِينَ',
  latin: "Innallāha ma'aṣ-ṣābirīn",
  translation: 'Sesungguhnya Allah bersama orang-orang yang sabar.',
  source: 'QS. Al-Baqarah: 153',
};
const hadith: Evidence = { type: 'hadits', translation: 'Senyummu kepada saudaramu adalah sedekah.', source: 'HR. Tirmidzi no. 1956' };

describe('evidenceText', () => {
  it('puts the Arabic, the latin, the meaning and the source on their own lines', () => {
    expect(evidenceText(verse)).toBe(
      "إِنَّ اللَّهَ مَعَ الصَّابِرِينَ\nInnallāha ma'aṣ-ṣābirīn\n“Sesungguhnya Allah bersama orang-orang yang sabar.”\n(QS. Al-Baqarah: 153)",
    );
  });

  it('leaves out the Arabic and latin when there are none', () => {
    expect(evidenceText(hadith)).toBe('“Senyummu kepada saudaramu adalah sedekah.”\n(HR. Tirmidzi no. 1956)');
  });
});

describe('evidencesText', () => {
  it('separates the evidences with a blank line', () => {
    expect(evidencesText([verse, hadith]).split('\n\n')).toHaveLength(2);
  });
});
