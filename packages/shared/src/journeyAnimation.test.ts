import { describe, expect, it } from 'vitest';
import { JOURNEY_BREATH_SECONDS, JOURNEY_END_HOLD_SECONDS, reelTimeline, type JourneyPost } from './journey.ts';
import {
  MAX_ANIMATION_CODE_CHARS,
  animationCheckTimes,
  animationCodeProblems,
  animationKey,
  animationScenePage,
  animationSceneSeconds,
  motlabProject,
  animationSlidePage,
  slideBeats,
} from './journeyAnimation.ts';

const FPS = 30;
const beats = [{ narration: 'satu dua' }, { narration: 'tiga empat' }];

describe('animationSceneSeconds', () => {
  it('gives each scene its voice and breath, and the last one the end hold too', () => {
    const [first, last] = animationSceneSeconds(beats, [2, 3], FPS);
    expect(first).toBeCloseTo(2 + JOURNEY_BREATH_SECONDS);
    expect(last).toBeCloseTo(3 + JOURNEY_BREATH_SECONDS + JOURNEY_END_HOLD_SECONDS);
  });

  it('adds up to the reel timeline so the voices land where the scenes start', () => {
    const scenes = animationSceneSeconds(beats, [2.013, 3.337], FPS);
    const { spans, totalFrames } = reelTimeline(beats, [2.013, 3.337], FPS);
    expect(scenes[0] * FPS).toBeCloseTo(spans[1].from);
    expect(scenes.reduce((sum, s) => sum + s, 0) * FPS).toBeCloseTo(totalFrames);
  });
});

describe('motlabProject', () => {
  it('lists one silent scene page per beat in order', () => {
    expect(motlabProject(2, FPS)).toEqual({ fps: FPS, scenes: ['scenes/01.html', 'scenes/02.html'], audio: [] });
    expect(animationScenePage(9)).toBe('scenes/10.html');
  });
});

describe('animationCheckTimes', () => {
  it('looks early and late in every scene, in video time', () => {
    expect(animationCheckTimes([10, 4])).toEqual([3, 8.5, 11.2, 13.4]);
  });
});

describe('animationKey', () => {
  const post = (narration: string, audio = ['a.wav']): Pick<JourneyPost, 'script' | 'audio'> => ({
    script: { title: '', beats: [{ kind: 'hook', narration, onScreen: '' }], evidences: [], slides: [], caption: '', hashtags: [], shortTitle: '' },
    audio,
  });

  it('stays the same for the same script and voices', () => {
    expect(animationKey(post('halo'))).toBe(animationKey(post('halo')));
  });

  it('changes when the narration or the voice changes', () => {
    expect(animationKey(post('halo'))).not.toBe(animationKey(post('halo lagi')));
    expect(animationKey(post('halo'))).not.toBe(animationKey(post('halo', ['b.wav'])));
  });
});

describe('animationCodeProblems', () => {
  const good = "import { line, C } from './lib.js';\nfunction a(g, t) { line(g, [[0, 0], [1, 1]]); }\nexport const SCENES = [a];";

  it('accepts scenes that only use the doodle library', () => {
    expect(animationCodeProblems(good)).toEqual([]);
  });

  it('needs the SCENES list', () => {
    expect(animationCodeProblems("import { C } from './lib.js';")).toContain('Harus ada `export const SCENES = [...]`');
  });

  it('refuses other imports, network access and eval', () => {
    const problems = animationCodeProblems(`import x from 'three';\n${good}\nfetch('/x'); eval('1'); const u = 'https://example.com';`);
    expect(problems).toEqual(
      expect.arrayContaining([
        "Hanya boleh import dari './lib.js', bukan 'three'",
        'Tidak boleh memakai akses jaringan',
        'Tidak boleh memakai eval / new Function',
        'Tidak boleh memakai alamat internet',
      ]),
    );
  });

  it('refuses randomness and the clock, which would differ between frames rendered in parallel', () => {
    expect(animationCodeProblems(`${good}\nconst r = Math.random();`)).toEqual(['Tidak boleh memakai waktu atau angka acak (adegan harus fungsi dari t saja)']);
  });

  it('refuses empty and oversized code', () => {
    expect(animationCodeProblems('  ')).toEqual(['Kode adegan kosong']);
    expect(animationCodeProblems(good + ' '.repeat(MAX_ANIMATION_CODE_CHARS))[0]).toMatch(/terlalu panjang/);
  });
});

describe('slideBeats', () => {
  const beats = (['hook', 'feeling', 'verse', 'verse', 'feeling', 'step', 'cta'] as const).map((kind) => ({ kind }));

  it('draws the hook on the cover, the last beat on the call to action and verse beats on verse slides', () => {
    const slides = (['cover', 'body', 'verse', 'verse', 'verse', 'body', 'cta'] as const).map((kind) => ({ kind }));
    expect(slideBeats(slides, beats)).toEqual([0, 1, 2, 3, 3, 5, 6]);
  });

  it('uses the beat at the same place when there is no verse beat', () => {
    expect(slideBeats([{ kind: 'cover' }, { kind: 'verse' }, { kind: 'cta' }], [{ kind: 'hook' }, { kind: 'step' }, { kind: 'cta' }])).toEqual([0, 1, 2]);
  });

  it('draws the beat that quotes the same passage', () => {
    const told = [{ kind: 'hook' as const }, { kind: 'story' as const, source: 'HR. Muslim no. 2734' }, { kind: 'verse' as const, source: 'QS. Al-Baqarah: 61' }];
    expect(slideBeats([{ kind: 'verse', source: 'QS. Al-Baqarah: 61' }, { kind: 'verse', source: 'HR. Muslim no. 2734' }], told)).toEqual([2, 1]);
  });

  it('names slide pages so they sort in order', () => {
    expect(animationSlidePage(0)).toBe('scenes/slide-01.html');
  });
});
