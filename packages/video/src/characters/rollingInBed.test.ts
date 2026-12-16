import { describe, expect, it } from 'vitest';
import { ON_TUMMY_FRAME, TUMMY_ROLL_DEG, backView, bodyRoll, plannedRoll, rollTransform, rollingArms } from './rollingInBed';

describe('plannedRoll', () => {
  it('starts lying on the back', () => {
    expect(plannedRoll(0)).toBe(0);
  });

  it('rolls to one side first, then to the other side, then onto the tummy', () => {
    const rolls = Array.from({ length: ON_TUMMY_FRAME + 1 }, (_, f) => plannedRoll(f));
    const firstSide = rolls.findIndex((roll) => roll < -30);
    const otherSide = rolls.findIndex((roll) => roll > 30);
    const tummy = rolls.findIndex((roll) => roll >= TUMMY_ROLL_DEG);
    expect(firstSide).toBeGreaterThan(0);
    expect(otherSide).toBeGreaterThan(firstSide);
    expect(tummy).toBeGreaterThan(otherSide);
  });

  it('stays on the tummy once there', () => {
    expect(plannedRoll(ON_TUMMY_FRAME + 300)).toBe(TUMMY_ROLL_DEG);
    expect(plannedRoll(Number.POSITIVE_INFINITY)).toBe(TUMMY_ROLL_DEG);
  });

  it('rolls slowly, only a few degrees from one frame to the next', () => {
    for (let f = 0; f <= ON_TUMMY_FRAME; f++) {
      expect(Math.abs(plannedRoll(f + 1) - plannedRoll(f))).toBeLessThan(4);
    }
  });

  it('takes several calm seconds for the whole tossing and turning', () => {
    expect(ON_TUMMY_FRAME).toBeGreaterThanOrEqual(180);
  });
});

describe('bodyRoll', () => {
  it('adds only a small, slow restless wriggle', () => {
    for (let f = 0; f < 100; f++) {
      const elapsed = ON_TUMMY_FRAME + f;
      expect(Math.abs(bodyRoll(elapsed, f) - TUMMY_ROLL_DEG)).toBeLessThanOrEqual(4);
      expect(Math.abs(bodyRoll(elapsed, f + 1) - bodyRoll(elapsed, f))).toBeLessThan(1);
    }
  });
});

describe('backView', () => {
  it('shows the face on the back and on a side, and the back of the head on the tummy', () => {
    expect(backView(0)).toBe(0);
    expect(backView(60)).toBe(0);
    expect(backView(-60)).toBe(0);
    expect(backView(TUMMY_ROLL_DEG)).toBeCloseTo(1);
  });
});

describe('rollTransform', () => {
  it('leaves the body at full width lying flat on the back', () => {
    expect(rollTransform(0)).toContain('scale(1 1)');
  });

  it('narrows the body while it lies on a side, but never to a sliver', () => {
    const width = Number(/scale\(([\d.]+) 1\)/.exec(rollTransform(90))?.[1]);
    expect(width).toBeLessThan(0.8);
    expect(width).toBeGreaterThan(0.5);
  });

  it('slides the body towards opposite sides for opposite rolls', () => {
    const shift = (roll: number) => Number(/^translate\((-?[\d.]+) /.exec(rollTransform(roll))?.[1]);
    expect(shift(-60)).toBeLessThan(0);
    expect(shift(60)).toBeGreaterThan(0);
  });
});

describe('rollingArms', () => {
  it('keeps the arms folded on the chest while lying on the back', () => {
    const { kiri, kanan } = rollingArms(0, 0);
    expect(kiri.siku).toBeCloseTo(-80);
    expect(kanan.siku).toBeCloseTo(-80);
  });

  it('folds the forearms up under the chin on the tummy', () => {
    const { kiri, kanan } = rollingArms(TUMMY_ROLL_DEG, 0);
    expect(kiri.siku).toBeCloseTo(-120);
    expect(kanan.siku).toBeCloseTo(-120);
    expect(kiri.bahu).toBeGreaterThan(20);
  });
});
