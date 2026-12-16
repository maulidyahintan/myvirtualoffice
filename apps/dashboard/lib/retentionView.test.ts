import { describe, expect, it } from 'vitest';
import type { Episode, SceneRetention } from '@kantor/shared';
import { clockText, flaggedScenes, retentionSceneLabel } from './retentionView';

const scene = (n: number, leftShare: number): SceneRetention => ({ scene: n, start: 0, end: 1, audienceStart: 1, audienceEnd: 1 - leftShare, leftShare });

describe('retentionSceneLabel', () => {
  it('names a story scene by its narration, shortened', () => {
    const ep = { script: { scenes: [{ narration: 'a'.repeat(80) }] } } as unknown as Episode;
    expect(retentionSceneLabel(ep, 0)).toBe(`${'a'.repeat(70)}…`);
  });

  it('names a memorization part by its verse', () => {
    const ep = { memorization: { verses: [{ number: 0 }, { number: 1 }] } } as unknown as Episode;
    expect(retentionSceneLabel(ep, 0)).toBe('Basmalah');
    expect(retentionSceneLabel(ep, 1)).toBe('Ayat 1');
  });

  it('names a compilation part by its chapter', () => {
    const ep = { compilation: { items: [{ id: 'x', title: 'Takut Gelap' }] } } as unknown as Episode;
    expect(retentionSceneLabel(ep, 0)).toBe('Takut Gelap');
  });
});

describe('flaggedScenes', () => {
  it('flags the three scenes that lost the most children', () => {
    expect(flaggedScenes([scene(1, 0.5), scene(2, 0.2), scene(3, 0.3), scene(4, 0.4)])).toEqual(new Set([1, 4, 3]));
  });

  it('does not flag scenes with only a small drop', () => {
    expect(flaggedScenes([scene(1, 0.05), scene(2, 0.2)])).toEqual(new Set([2]));
  });
});

describe('clockText', () => {
  it('shows seconds as minutes and seconds', () => {
    expect(clockText(65.4)).toBe('1:05');
    expect(clockText(-3)).toBe('0:00');
  });
});
