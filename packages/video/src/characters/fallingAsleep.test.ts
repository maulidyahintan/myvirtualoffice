import { describe, expect, it } from 'vitest';
import { EYES_SHUT_FRAME, FALLING_ASLEEP_FACE, Z_RISE_FRAMES, drowsyEyelid, sleepyZVisibility, sleepyZs } from './fallingAsleep';

describe('drowsyEyelid', () => {
  it('starts with sleepy, mostly open eyes', () => {
    expect(drowsyEyelid(0)).toBeLessThan(0.3);
  });

  it('is fully shut once asleep, and stays shut', () => {
    expect(drowsyEyelid(EYES_SHUT_FRAME)).toBe(1);
    expect(drowsyEyelid(EYES_SHUT_FRAME + 500)).toBe(1);
    expect(drowsyEyelid(Number.POSITIVE_INFINITY)).toBe(1);
  });

  it('closes slowly over a few seconds, lifting a little in between as if fighting sleep', () => {
    expect(EYES_SHUT_FRAME).toBeGreaterThanOrEqual(90);
    const lids = Array.from({ length: EYES_SHUT_FRAME }, (_, f) => drowsyEyelid(f));
    const lifts = lids.filter((lid, f) => f > 0 && lid < lids[f - 1]);
    expect(lifts.length).toBeGreaterThan(0);
  });

  it('changes only a little from one frame to the next, so it never blinks quickly', () => {
    for (let f = 0; f <= EYES_SHUT_FRAME; f++) {
      expect(Math.abs(drowsyEyelid(f + 1) - drowsyEyelid(f))).toBeLessThan(0.04);
    }
  });
});

describe('sleepyZVisibility', () => {
  it('shows no "z" while still dozing off and fades them in once asleep', () => {
    expect(sleepyZVisibility(EYES_SHUT_FRAME - 1)).toBe(0);
    expect(sleepyZVisibility(EYES_SHUT_FRAME + 10)).toBeGreaterThan(0);
    expect(sleepyZVisibility(Number.POSITIVE_INFINITY)).toBe(1);
  });
});

describe('sleepyZs', () => {
  it('draws nothing before the eyes are shut', () => {
    expect(sleepyZs(30, 30)).toEqual([]);
  });

  it('floats a few "z"s that rise and grow as they go', () => {
    const asleep = Number.POSITIVE_INFINITY;
    const zs = sleepyZs(0, asleep);
    expect(zs.length).toBe(3);
    const [first] = sleepyZs(10, asleep);
    const later = sleepyZs(40, asleep)[0];
    expect(later.y).toBeLessThan(first.y);
    expect(later.size).toBeGreaterThan(first.size);
  });

  it('fades each "z" softly in and out without popping', () => {
    const asleep = Number.POSITIVE_INFINITY;
    expect(sleepyZs(0, asleep)[0].opacity).toBeCloseTo(0);
    for (let f = 0; f < Z_RISE_FRAMES; f++) {
      expect(Math.abs(sleepyZs(f + 1, asleep)[0].opacity - sleepyZs(f, asleep)[0].opacity)).toBeLessThan(0.05);
    }
  });
});

describe('FALLING_ASLEEP_FACE', () => {
  it('uses the calm face, whose mouth is a small closed smile', () => {
    expect(FALLING_ASLEEP_FACE).toBe('calm');
  });
});
