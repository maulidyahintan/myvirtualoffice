import { describe, expect, it } from 'vitest';
import {
  SLEEP_BREATH_LIFT_PX,
  SLEEP_BREATH_PERIOD_FRAMES,
  childSleepArms,
  lyingTransform,
  sleepBlanketFold,
  sleepBlanketPath,
  sleepBreath,
  sleepBreathLift,
} from './sleepMotion';

describe('sleepBreath', () => {
  it('starts breathed out and is fully breathed in halfway through the breath', () => {
    expect(sleepBreath(0)).toBeCloseTo(0);
    expect(sleepBreath(SLEEP_BREATH_PERIOD_FRAMES / 2)).toBeCloseTo(1);
    expect(sleepBreath(SLEEP_BREATH_PERIOD_FRAMES)).toBeCloseTo(0);
  });

  it('takes a few calm seconds per breath', () => {
    expect(SLEEP_BREATH_PERIOD_FRAMES).toBeGreaterThanOrEqual(90);
  });

  it('changes only a little from one frame to the next, so it never jerks', () => {
    for (let f = 0; f < SLEEP_BREATH_PERIOD_FRAMES; f++) {
      expect(Math.abs(sleepBreath(f + 1) - sleepBreath(f))).toBeLessThan(0.05);
    }
  });
});

describe('sleepBreathLift', () => {
  it('lifts the blanket a few pixels at most', () => {
    const lifts = Array.from({ length: SLEEP_BREATH_PERIOD_FRAMES }, (_, f) => sleepBreathLift(f));
    expect(Math.min(...lifts)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...lifts)).toBeLessThanOrEqual(SLEEP_BREATH_LIFT_PX);
  });
});

describe('lyingTransform', () => {
  it('turns the child a quarter turn so the head lies on the left', () => {
    expect(lyingTransform(0)).toContain('rotate(-90)');
  });

  it('raises the body a little when breathing in', () => {
    const y = (t: string) => Number(/translate\(\S+ (\S+)\)/.exec(t)?.[1]);
    expect(y(lyingTransform(SLEEP_BREATH_PERIOD_FRAMES / 2))).toBeLessThan(y(lyingTransform(0)));
  });
});

describe('childSleepArms', () => {
  it('keeps both arms folded in front of the chest', () => {
    const { kiri, kanan } = childSleepArms(0);
    expect(kiri).toEqual(kanan);
    expect(kiri.siku).toBeLessThan(-60);
  });
});

describe('sleepBlanketPath', () => {
  it('is a closed outline whose top rises with the breath', () => {
    expect(sleepBlanketPath(0).endsWith('Z')).toBe(true);
    expect(sleepBlanketPath(3)).not.toBe(sleepBlanketPath(0));
  });
});

describe('sleepBlanketFold', () => {
  it('moves the hem at the chest up with the breath, keeping its bottom on the bed', () => {
    const out = sleepBlanketFold(0);
    const inhaled = sleepBlanketFold(3);
    expect(inhaled.y).toBe(out.y - 3);
    expect(inhaled.y + inhaled.height).toBe(out.y + out.height);
  });
});
