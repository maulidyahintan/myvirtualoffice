import { describe, expect, it } from 'vitest';
import type { ArmPose } from './motion';
import { frontPalm } from './scratchingHead';
import {
  CYCLE_FRAMES,
  GLANCE_FRAMES,
  GLANCE_START,
  PEEK_FRAMES,
  PEEK_START,
  glanceAmount,
  napkinTwist,
  palmTargets,
  peekAmount,
  rubStrength,
  wipingArms,
  wipingLook,
} from './wipingHandsWithNapkin';

const FRONT_SHOULDER = { x: 164, y: 216 };
/** The dining table's front edge (see NapkinWiping.tsx): the hands stay below it, out of Mother's sight. */
const TABLE_FRONT_Y = 272;
const glanceMiddle = GLANCE_START + GLANCE_FRAMES / 2;
const peekMiddle = PEEK_START + PEEK_FRAMES / 2;
const step = (a: ArmPose, b: ArmPose): number => Math.max(Math.abs(a.bahu - b.bahu), Math.abs(a.siku - b.siku));

describe('wiping hands with a napkin under the table', () => {
  it('rubs the hands fully at the start, without glancing or peeking', () => {
    expect(rubStrength(0)).toBeCloseTo(1);
    expect(glanceAmount(0)).toBe(0);
    expect(peekAmount(0)).toBe(0);
  });

  it('slows the rubbing guiltily while glancing at Mother, and stops it while peeking at the fingers', () => {
    expect(glanceAmount(glanceMiddle)).toBeCloseTo(1);
    expect(rubStrength(glanceMiddle)).toBeLessThan(0.5);
    expect(rubStrength(glanceMiddle)).toBeGreaterThan(0);
    expect(peekAmount(peekMiddle)).toBeCloseTo(1);
    expect(rubStrength(peekMiddle)).toBeCloseTo(0);
  });

  it('keeps both hands under the table the whole time', () => {
    for (let frame = 0; frame < CYCLE_FRAMES; frame += 3) {
      const { back, front } = palmTargets(frame);
      expect(back.y).toBeGreaterThan(TABLE_FRONT_Y);
      expect(front.y).toBeGreaterThan(TABLE_FRONT_Y);
    }
  });

  it('parts the hands a little when peeking at the stained fingers', () => {
    const rubbing = palmTargets(0);
    const peeking = palmTargets(peekMiddle);
    expect(peeking.front.x - peeking.back.x).toBeGreaterThan(rubbing.front.x - rubbing.back.x);
  });

  it('brings the front palm to its rubbing spot', () => {
    for (const frame of [0, 40, peekMiddle]) {
      const palm = frontPalm(wipingArms(frame).kanan, FRONT_SHOULDER);
      const target = palmTargets(frame).front;
      expect(Math.hypot(palm.x - target.x, palm.y - target.y)).toBeLessThan(1);
    }
  });

  it('moves the arms softly from frame to frame, never jerking', () => {
    for (let frame = 1; frame < CYCLE_FRAMES * 2; frame++) {
      const before = wipingArms(frame - 1);
      const now = wipingArms(frame);
      expect(step(before.kiri, now.kiri)).toBeLessThan(6);
      expect(step(before.kanan, now.kanan)).toBeLessThan(6);
    }
  });

  it('glances towards the side where Mother is', () => {
    expect(wipingLook(glanceMiddle, 0.5).gazeX).toBeCloseTo(1);
    expect(wipingLook(glanceMiddle, -0.5).gazeX).toBeCloseTo(-1);
    expect(wipingLook(glanceMiddle, -0.5).headTiltDeg).toBeLessThan(0);
  });

  it('keeps the eyes down on the hidden hands while rubbing, and bows a little more with a sigh when peeking', () => {
    expect(wipingLook(0, 1).gazeY).toBeGreaterThan(0.8);
    expect(wipingLook(peekMiddle, 1).headDuckPx).toBeGreaterThan(wipingLook(0, 1).headDuckPx);
  });

  it('twists the napkin with the rubbing and holds it still while peeking', () => {
    expect(Math.abs(napkinTwist(8))).toBeGreaterThan(0);
    expect(napkinTwist(peekMiddle)).toBeCloseTo(0);
  });

  it('glances and peeks again in every round', () => {
    expect(glanceAmount(glanceMiddle + CYCLE_FRAMES * 2)).toBeCloseTo(glanceAmount(glanceMiddle));
    expect(peekAmount(peekMiddle + CYCLE_FRAMES * 3)).toBeCloseTo(peekAmount(peekMiddle));
  });

  it('is rubbing when the start of the action is unknown', () => {
    expect(rubStrength(Number.POSITIVE_INFINITY)).toBeCloseTo(1);
  });
});
