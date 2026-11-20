import { describe, expect, it } from 'vitest';
import { armEnd, type Point } from './interactions';
import type { ArmPose } from './motion';
import {
  MOTHER_LEFT_SHOULDER,
  MOTHER_RIGHT_SHOULDER,
  RUB_RIG,
  SHOULDERS_REACH_FRAMES,
  SHOULDERS_REST_POSE,
  childShoulders,
  handTargets,
  holdingShouldersArms,
  shoulderRub,
  shouldersReach,
} from './holdingShoulders';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM } from './towelMotion';

const ARM_LENGTH = MOTHER_UPPER_ARM + MOTHER_FOREARM;

/** Where the hands are on screen: the left arm is unmirrored, the right one mirrored around its shoulder. */
function hands(elapsed: number): { left: Point; right: Point } {
  const arms = holdingShouldersArms(elapsed);
  const left = armEnd(MOTHER_LEFT_SHOULDER, arms.kiri, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  const rightEnd = armEnd(MOTHER_RIGHT_SHOULDER, arms.kanan, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  return { left, right: { x: 2 * MOTHER_RIGHT_SHOULDER.x - rightEnd.x, y: rightEnd.y } };
}

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const step = (a: ArmPose, b: ArmPose): number => Math.max(Math.abs(a.bahu - b.bahu), Math.abs(a.siku - b.siku));

describe('holdingShoulders', () => {
  it('places the child at Mother right, its shoulders at her shoulder height and within reach of both arms', () => {
    const { near, far } = childShoulders();
    expect(near.x).toBeGreaterThan(MOTHER_RIGHT_SHOULDER.x);
    expect(far.x).toBeGreaterThan(near.x);
    expect(Math.abs(near.y - MOTHER_LEFT_SHOULDER.y)).toBeLessThan(10);
    expect(distance(MOTHER_LEFT_SHOULDER, near)).toBeLessThan(ARM_LENGTH);
    expect(distance(MOTHER_RIGHT_SHOULDER, far)).toBeLessThan(ARM_LENGTH);
  });

  it('starts with both arms resting and brings them up smoothly', () => {
    expect(holdingShouldersArms(0)).toEqual({ kiri: SHOULDERS_REST_POSE, kanan: SHOULDERS_REST_POSE });
    expect(shouldersReach(SHOULDERS_REACH_FRAMES / 2)).toBeCloseTo(0.5);
    expect(shouldersReach(SHOULDERS_REACH_FRAMES * 3)).toBe(1);
  });

  it('rests the left hand on the near shoulder and the right hand on the far shoulder once reached', () => {
    for (let f = SHOULDERS_REACH_FRAMES; f < 300; f += 7) {
      const { left, right } = hands(f);
      const targets = handTargets(f);
      expect(left.x).toBeCloseTo(targets.near.x, 3);
      expect(left.y).toBeCloseTo(targets.near.y, 3);
      expect(right.x).toBeCloseTo(targets.far.x, 3);
      expect(right.y).toBeCloseTo(targets.far.y, 3);
    }
  });

  it('only rubs the shoulders a little, and not before the hands are there', () => {
    expect(shoulderRub(0)).toBe(0);
    expect(shoulderRub(SHOULDERS_REACH_FRAMES)).toBeCloseTo(0);
    for (let f = 0; f < 300; f += 5) expect(Math.abs(shoulderRub(f))).toBeLessThanOrEqual(RUB_RIG);
  });

  it('moves both arms gently, without jerks from frame to frame', () => {
    for (let f = 0; f < 300; f++) {
      const now = holdingShouldersArms(f);
      const next = holdingShouldersArms(f + 1);
      expect(step(now.kiri, next.kiri)).toBeLessThan(8);
      expect(step(now.kanan, next.kanan)).toBeLessThan(8);
    }
  });
});
