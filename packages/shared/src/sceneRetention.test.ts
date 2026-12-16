import { describe, expect, it } from 'vitest';
import { audienceAt, isRetentionDue, percentText, sceneRetention, weakestScenes, type RetentionPoint } from './sceneRetention.ts';

const CURVE: RetentionPoint[] = [
  { ratio: 0.1, watch: 1 },
  { ratio: 0.5, watch: 0.8 },
  { ratio: 1, watch: 0.4 },
];

describe('audienceAt', () => {
  it('reads between two points of the curve', () => {
    expect(audienceAt(CURVE, 0.3)).toBeCloseTo(0.9);
  });

  it('uses the first and last point outside the curve', () => {
    expect(audienceAt(CURVE, 0)).toBe(1);
    expect(audienceAt(CURVE, 1.2)).toBe(0.4);
  });

  it('reads a curve given in any order, and nothing from an empty one', () => {
    expect(audienceAt([...CURVE].reverse(), 0.75)).toBeCloseTo(0.6);
    expect(audienceAt([], 0.5)).toBe(0);
  });
});

describe('sceneRetention', () => {
  it('gives every scene the viewers at its start and end and the share who left', () => {
    const scenes = sceneRetention(CURVE, 100, [
      { start: 10, duration: 40 },
      { start: 50, duration: 50 },
    ]);
    expect(scenes).toHaveLength(2);
    expect(scenes[0]).toMatchObject({ scene: 1, start: 10, end: 50, audienceStart: 1 });
    expect(scenes[0].audienceEnd).toBeCloseTo(0.8);
    expect(scenes[0].leftShare).toBeCloseTo(0.2);
    expect(scenes[1].leftShare).toBeCloseTo(0.5);
  });

  it('never reports a negative loss when a scene is rewatched', () => {
    const rising: RetentionPoint[] = [
      { ratio: 0.5, watch: 0.5 },
      { ratio: 1, watch: 0.9 },
    ];
    expect(sceneRetention(rising, 10, [{ start: 5, duration: 5 }])[0].leftShare).toBe(0);
  });

  it('returns nothing without a curve or a video length', () => {
    expect(sceneRetention([], 100, [{ start: 0, duration: 10 }])).toEqual([]);
    expect(sceneRetention(CURVE, 0, [{ start: 0, duration: 10 }])).toEqual([]);
  });
});

describe('weakestScenes', () => {
  it('lists the scenes that lost the most viewers first', () => {
    const scenes = sceneRetention(CURVE, 100, [
      { start: 10, duration: 40 },
      { start: 50, duration: 50 },
    ]);
    expect(weakestScenes(scenes, 1).map((s) => s.scene)).toEqual([2]);
    expect(weakestScenes(scenes, -1)).toEqual([]);
  });
});

describe('percentText', () => {
  it('rounds to a whole percentage', () => {
    expect(percentText(0.426)).toBe('43%');
  });
});

describe('isRetentionDue', () => {
  const NOW = new Date('2026-12-16T00:00:00Z');
  const aired = { youtube: { videoId: 'abc', publishTime: '2026-12-01T00:00:00Z' }, render: { scenes: [{}] } };

  it('measures an aired video that was never measured', () => {
    expect(isRetentionDue(aired, NOW)).toBe(true);
  });

  it('waits until a new video has a few days of views', () => {
    expect(isRetentionDue({ ...aired, youtube: { videoId: 'abc', publishTime: '2026-12-15T00:00:00Z' } }, NOW)).toBe(false);
  });

  it('measures again only after a few days, or right away for a re-uploaded video', () => {
    expect(isRetentionDue({ ...aired, retention: { measuredAt: '2026-12-15T00:00:00Z', videoId: 'abc' } }, NOW)).toBe(false);
    expect(isRetentionDue({ ...aired, retention: { measuredAt: '2026-12-10T00:00:00Z', videoId: 'abc' } }, NOW)).toBe(true);
    expect(isRetentionDue({ ...aired, retention: { measuredAt: '2026-12-15T00:00:00Z', videoId: 'old' } }, NOW)).toBe(true);
  });

  it('skips episodes that are not on YouTube or have no scene timing', () => {
    expect(isRetentionDue({ render: { scenes: [{}] } }, NOW)).toBe(false);
    expect(isRetentionDue({ youtube: { videoId: 'abc' }, render: {} }, NOW)).toBe(false);
  });
});
