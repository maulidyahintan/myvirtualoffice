import { describe, expect, it } from 'vitest';
import { QARI_REPEAT_GAP_SECONDS, isQariRecording, qariRepeatFilter, qariUnavailableReason, qariVerseUrl, versesWithoutRecording } from './qariRecitation.ts';
import type { Episode, MemorizationVerse } from './types.ts';

const verse = (number: number): MemorizationVerse => ({ number, arabic: '', latin: '', meaning: '', background: 'dawn', moods: [] });

function memorizationEpisode(overrides: Partial<Episode> = {}): Episode {
  return {
    id: 'hafalan-test',
    created: '',
    modified: '',
    status: 'needs_audio',
    revisionCount: 0,
    log: [],
    idea: {
      title: 'Hafalan',
      series: 'memorization',
      age: '1-10',
      moralMessage: '',
      type: 'memorization',
      memorization: { surah: 98, surahName: 'Al-Bayyinah', verseFrom: 1, verseTo: 2, repetitions: 1, basmalah: true },
      reason: '',
      references: [],
      format: 'standard',
    },
    memorization: { surahName: 'Al-Bayyinah', surahMeaning: 'Bukti Nyata', verses: [verse(0), verse(1), verse(2)] },
    ...overrides,
  } as Episode;
}

describe('qariVerseUrl', () => {
  it('builds the three-digit surah and verse file name', () => {
    expect(qariVerseUrl(98, 1)).toBe('https://everyayah.com/data/Husary_128kbps/098001.mp3');
    expect(qariVerseUrl(2, 255)).toBe('https://everyayah.com/data/Husary_128kbps/002255.mp3');
  });

  it('reads the basmalah (verse 0) from Al-Fatihah verse 1', () => {
    expect(qariVerseUrl(98, 0)).toBe('https://everyayah.com/data/Husary_128kbps/001001.mp3');
  });

  it.each([
    [0, 1],
    [115, 1],
    [1.5, 1],
    [2, -1],
    [2, 1.5],
  ])('rejects surah %s verse %s', (surah, number) => {
    expect(() => qariVerseUrl(surah, number)).toThrow();
  });
});

describe('qariRepeatFilter', () => {
  it('keeps a verse read once as it is', () => {
    expect(qariRepeatFilter(1)).toBeUndefined();
    expect(qariRepeatFilter(0)).toBeUndefined();
  });

  it('repeats the reading with a gap after each one', () => {
    const gap = QARI_REPEAT_GAP_SECONDS;
    expect(qariRepeatFilter(3)).toBe(
      `[0:a]apad=pad_dur=${gap}[r0];[1:a]apad=pad_dur=${gap}[r1];[2:a]apad=pad_dur=${gap}[r2];[r0][r1][r2]concat=n=3:v=0:a=1[out]`,
    );
  });
});

describe('qariUnavailableReason', () => {
  it('allows a memorization episode with its verse text and no recording', () => {
    expect(qariUnavailableReason(memorizationEpisode())).toBeUndefined();
  });

  it('allows a per-verse episode that already has some verses recorded', () => {
    expect(qariUnavailableReason(memorizationEpisode({ recordingMode: 'per-scene', audioFile: 'audio/x.mp3', audioPerScene: ['a', null, null] }))).toBeUndefined();
  });

  it('refuses a story episode', () => {
    const ep = memorizationEpisode();
    expect(qariUnavailableReason({ ...ep, idea: { ...ep.idea, type: 'story', memorization: undefined } })).toMatch(/hanya untuk video hafalan/);
  });

  it('refuses before the surah text is fetched', () => {
    expect(qariUnavailableReason(memorizationEpisode({ memorization: undefined }))).toMatch(/Teks surat/);
  });

  it('refuses an episode that already has one whole recording', () => {
    expect(qariUnavailableReason(memorizationEpisode({ audioParts: ['audio/x.mp3'] }))).toMatch(/mode rekam per ayat/);
  });
});

describe('versesWithoutRecording', () => {
  it('lists every verse when nothing is recorded', () => {
    expect(versesWithoutRecording(memorizationEpisode())).toEqual([0, 1, 2]);
  });

  it('skips verses that already have a recording', () => {
    expect(versesWithoutRecording(memorizationEpisode({ audioPerScene: [null, 'audio/a.mp3', null] }))).toEqual([0, 2]);
  });
});

describe('isQariRecording', () => {
  it('tells a qari file from the owner upload', () => {
    expect(isQariRecording('audio/hafalan-adegan-2-qari-abc.mp3')).toBe(true);
    expect(isQariRecording('audio/hafalan-adegan-2-abc.m4a')).toBe(false);
    expect(isQariRecording(null)).toBe(false);
  });
});
