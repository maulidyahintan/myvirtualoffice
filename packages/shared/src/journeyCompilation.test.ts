import { describe, expect, it } from 'vitest';
import {
  chapterTime,
  compilationIdea,
  compilationPartAt,
  compilationParts,
  compilationPartTitle,
  compilationProblems,
  compilationScript,
  journeyCompilationChapters,
} from './journeyCompilation.ts';
import type { JourneyBeat, JourneyPost, JourneyScript } from './journey.ts';

const FPS = 30;
const beat = (kind: JourneyBeat['kind'], narration = 'kata kata'): JourneyBeat => ({ kind, narration, onScreen: narration });
const script = (title: string, beats: JourneyBeat[], sources: string[]): JourneyScript => ({
  title: `${title} (internal)`,
  shortTitle: `${title} #Shorts #Renungan`,
  beats,
  evidences: sources.map((source) => ({ text: source, source })),
  slides: [],
  caption: '',
  hashtags: ['renungan', title.toLowerCase()],
  voice: 'female',
});
/** A finished reel whose every beat speaks for ten seconds. */
const reel = (id: string, title: string, sources: string[], over: Partial<JourneyPost> = {}): JourneyPost => {
  const beats = [beat('hook'), beat('verse'), beat('cta')];
  return {
    id,
    status: 'ready',
    created: '2026-12-20T01:00:00Z',
    updated: '2026-12-20T01:00:00Z',
    idea: { theme: 't', feeling: 'f', angle: '', evidence: '' },
    script: script(title, beats, sources),
    audio: beats.map((_, i) => `suara-${i + 1}.wav`),
    audioSeconds: beats.map(() => 10),
    log: [],
    ...over,
  };
};
const asr1 = reel('a', 'Waktu terbuang', ["QS. Al-'Asr: 1-3"]);
const asr2 = reel('b', 'Nasihat yang menyelamatkan', ["QS. Al-'Asr: 1-3", 'HR. Muslim no. 55']);

describe('compilationProblems', () => {
  it('accepts a finished, fully voiced reel', () => {
    expect(compilationProblems(asr1)).toEqual([]);
    expect(compilationProblems({ ...asr1, status: 'needs_review' })).toEqual([]);
  });

  it('says why a post cannot go in', () => {
    expect(compilationProblems({ ...asr1, format: 'long' })).toEqual(['bukan Reel']);
    expect(compilationProblems({ ...asr1, status: 'needs_script_approval' })).toEqual(['videonya belum jadi']);
    expect(compilationProblems({ ...asr1, audio: ['a.wav', null, 'c.wav'] })).toEqual(['suaranya belum lengkap']);
    expect(compilationProblems({ ...asr1, script: undefined })).toContain('belum punya naskah');
  });
});

describe('compilationPartTitle', () => {
  it("uses the reel's YouTube title without hashtags", () => {
    expect(compilationPartTitle(asr1.script!)).toBe('Waktu terbuang');
  });
});

describe('compilationPartAt', () => {
  const parts = compilationParts([asr1, asr2]);

  it('finds the reel each beat comes from', () => {
    expect(compilationPartAt(parts, 0)).toEqual({ index: 0, total: 2, title: 'Waktu terbuang' });
    expect(compilationPartAt(parts, 3)).toEqual({ index: 1, total: 2, title: 'Nasihat yang menyelamatkan' });
    expect(compilationPartAt(parts, 6)).toBeUndefined();
  });
});

describe('chapterTime', () => {
  it('writes minutes and seconds, with hours past an hour', () => {
    expect(chapterTime(0)).toBe('0:00');
    expect(chapterTime(95.8)).toBe('1:35');
    expect(chapterTime(3725)).toBe('1:02:05');
  });
});

describe('journeyCompilationChapters', () => {
  it('starts each reel where the render places its first voice (voices plus breaths)', () => {
    const chapters = journeyCompilationChapters([asr1, asr2], FPS);
    // three beats of ten seconds, each followed by a 0.6 s breath
    expect(chapters).toEqual([
      { start: 0, title: 'Waktu terbuang' },
      { start: 31.8, title: 'Nasihat yang menyelamatkan' },
    ]);
  });
});

describe('compilationScript', () => {
  const result = compilationScript([asr1, asr2], "Kumpulan renungan Al-'Asr", FPS);

  it("plays the reels' beats one after another, with no carousel", () => {
    expect(result.beats).toHaveLength(6);
    expect(result.slides).toEqual([]);
    expect(result.title).toBe("[Kompilasi] Kumpulan renungan Al-'Asr");
    expect(result.shortTitle).toBe("Kumpulan renungan Al-'Asr");
  });

  it('lists every evidence and hashtag once', () => {
    expect(result.evidences.map((e) => e.source)).toEqual(["QS. Al-'Asr: 1-3", 'HR. Muslim no. 55']);
    expect(result.hashtags).toEqual(['renungan', 'waktu terbuang', 'nasihat yang menyelamatkan']);
  });

  it('gives the YouTube description a chapter per reel and the sources', () => {
    expect(result.caption).toContain('0:00 Waktu terbuang\n0:31 Nasihat yang menyelamatkan');
    expect(result.caption).toContain("- QS. Al-'Asr: 1-3\n- HR. Muslim no. 55");
  });

  it('keeps a YouTube title within 100 characters', () => {
    expect(compilationScript([asr1, asr2], 'x'.repeat(130), FPS).shortTitle).toHaveLength(100);
  });
});

describe('compilationIdea', () => {
  it('names the reels and their sources', () => {
    expect(compilationIdea('Al-Asr', [asr1, asr2])).toEqual({
      theme: 'Al-Asr',
      feeling: 'Kompilasi 2 reel',
      angle: 'Waktu terbuang · Nasihat yang menyelamatkan',
      evidence: "QS. Al-'Asr: 1-3; HR. Muslim no. 55",
    });
  });
});
