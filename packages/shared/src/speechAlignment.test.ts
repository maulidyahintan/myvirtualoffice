import { describe, expect, it } from 'vitest';
import { alignChunks, alignedLineStarts, alignedPhraseSeconds, narrationChunks, phraseLocator } from './speechAlignment.ts';

// scene 8 of the swing episode, with the pauses ffmpeg found in its AI voice (32.28 s)
const SCENE_8 =
  'Ali mulai berayun. Satu, dua, tiga, empat, lima... Mamas tidak tahan lagi. Ia memegang tali ayunan. "Sudah, sudah! Sekarang giliranku!" Ayunan jadi oleng. Ali hampir terjatuh. "Aduh, Mamas! Aku kaget!"';
const SCENE_8_PAUSES = [
  [2.637, 3.311],
  [4.581, 5.194],
  [6.478, 7.167],
  [8.437, 9.132],
  [10.437, 10.934],
  [12.068, 12.561],
  [15.003, 15.59],
  [17.902, 18.327],
  [20.054, 20.525],
  [22.132, 23.19],
  [25.213, 25.602],
  [27.611, 28.047],
  [31.689, 32.28],
].map(([start, end]) => ({ start, end }));
const SCENE_8_SECONDS = 32.28;

describe('narrationChunks', () => {
  it('cuts the narration after every punctuation mark, closing quotes included', () => {
    const chunks = narrationChunks('Satu, dua. "Sudah!" Lalu');
    expect(chunks.map((c) => c.endsSentence)).toEqual([false, true, true, false]);
  });
});

describe('alignedPhraseSeconds', () => {
  it('places a phrase after a counted list where the voice says it, not seconds early', () => {
    // the voice says "Mamas tidak tahan" right after the pause ending at 12.56 s
    expect(alignedPhraseSeconds(SCENE_8, 'Mamas tidak tahan', SCENE_8_PAUSES, SCENE_8_SECONDS)).toBeCloseTo(12.56, 1);
    expect(alignedPhraseSeconds(SCENE_8, 'Ia memegang', SCENE_8_PAUSES, SCENE_8_SECONDS)).toBeCloseTo(15.59, 1);
  });

  it('keeps every later phrase in order and inside the recording', () => {
    const phrases = ['Ali mulai', 'Satu', 'lima', 'Mamas tidak tahan', 'Ia memegang', 'Ayunan jadi oleng', 'Ali hampir', 'Aku kaget'];
    const times = phrases.map((p) => alignedPhraseSeconds(SCENE_8, p, SCENE_8_PAUSES, SCENE_8_SECONDS) ?? -1);
    expect([...times].sort((a, b) => a - b)).toEqual(times);
    expect(times[0]).toBe(0);
    expect(times.at(-1)).toBeLessThan(SCENE_8_SECONDS);
  });

  it('spreads by word weight when the recording has no pauses', () => {
    const t = alignedPhraseSeconds('Satu dua tiga empat', 'tiga', [], 8);
    expect(t).toBeGreaterThan(3);
    expect(t).toBeLessThan(5);
  });

  it('is undefined for a phrase not in the narration', () => {
    expect(alignedPhraseSeconds(SCENE_8, 'tidak ada', SCENE_8_PAUSES, SCENE_8_SECONDS)).toBeUndefined();
  });
});

describe('alignChunks', () => {
  it('covers the recording from start to end without gaps going backwards', () => {
    const chunks = alignChunks(SCENE_8, SCENE_8_PAUSES, SCENE_8_SECONDS);
    expect(chunks[0].start).toBe(0);
    expect(chunks.at(-1)?.end).toBeCloseTo(SCENE_8_SECONDS);
    for (let i = 1; i < chunks.length; i++) expect(chunks[i].start).toBeGreaterThanOrEqual(chunks[i - 1].end - 1e-9);
  });
});

describe('phraseLocator', () => {
  it('uses the recording when its pauses are known', () => {
    const locate = phraseLocator(SCENE_8, 15, 900, 30, { pauses: SCENE_8_PAUSES, seconds: SCENE_8_SECONDS });
    expect(locate('Mamas tidak tahan')).toBe(Math.round(15 + 12.561 * 30));
  });

  it('falls back to spreading by word weight without a recording', () => {
    const locate = phraseLocator('Satu dua tiga empat', 0, 100, 30);
    expect(locate('tiga')).toBeGreaterThan(30);
    expect(locate('lima')).toBeUndefined();
  });
});

describe('alignedLineStarts', () => {
  it('starts each subtitle line where the voice says its first word', () => {
    const starts = alignedLineStarts(SCENE_8, ['Ali mulai berayun.', 'Satu, dua, tiga, empat, lima...', 'Mamas tidak tahan lagi.'], { pauses: SCENE_8_PAUSES, seconds: SCENE_8_SECONDS });
    expect(starts[0]).toBe(0);
    expect(starts[1]).toBeCloseTo(3.31, 1);
    expect(starts[2]).toBeCloseTo(12.56, 1);
  });
});
