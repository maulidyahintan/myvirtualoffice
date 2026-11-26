import { describe, expect, it } from 'vitest';
import { armEnd, type Point } from './interactions';
import type { ArmPose } from './motion';
import {
  MOTHER_LEFT_SHOULDER,
  MOTHER_RIGHT_SHOULDER,
  RUB_RIG,
  SHOULDERS_REACH_FRAMES,
  SHOULDERS_REST_POSE,
  SHOULDERS_CHILD_OFFSET_RIG,
  LAP_POSE,
  childShoulders,
  handTarget,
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
  it('places the child beside Mother, clear of her kneeling body, its near shoulder within reach of her right arm', () => {
    const { near } = childShoulders();
    // Mother's kneeling body reaches about 80 rig units right of her centre; the child's body is narrower
    expect(SHOULDERS_CHILD_OFFSET_RIG).toBeGreaterThanOrEqual(140);
    expect(near.x).toBeGreaterThan(MOTHER_RIGHT_SHOULDER.x + 40);
    expect(Math.abs(near.y - MOTHER_RIGHT_SHOULDER.y)).toBeLessThan(20);
    expect(distance(MOTHER_RIGHT_SHOULDER, near)).toBeLessThan(ARM_LENGTH);
  });

  it("holds the child below its head, not on its cheek", () => {
    // the child's head, seen from the front, comes down to about rig y 214 at the near shoulder (child rig)
    const { near } = childShoulders();
    const chinInMotherRig = 400 - (400 - 214) * (0.82 / 1.22) - 80;
    expect(near.y).toBeGreaterThan(chinInMotherRig);
  });

  it('starts with both arms resting and brings the right one up smoothly', () => {
    expect(holdingShouldersArms(0)).toEqual({ kiri: SHOULDERS_REST_POSE, kanan: SHOULDERS_REST_POSE });
    expect(shouldersReach(SHOULDERS_REACH_FRAMES / 2)).toBeCloseTo(0.5);
    expect(shouldersReach(SHOULDERS_REACH_FRAMES * 3)).toBe(1);
  });

  it("rests the right hand on the child's near shoulder and the left one in her lap, below her chest", () => {
    const lap = armEnd(MOTHER_LEFT_SHOULDER, LAP_POSE, MOTHER_UPPER_ARM, MOTHER_FOREARM);
    expect(lap.y).toBeGreaterThan(MOTHER_LEFT_SHOULDER.y + 60);
    expect(lap.x).toBeGreaterThan(MOTHER_LEFT_SHOULDER.x);
    for (let f = SHOULDERS_REACH_FRAMES; f < 300; f += 7) {
      const { right } = hands(f);
      const target = handTarget(f);
      expect(right.x).toBeCloseTo(target.x, 3);
      expect(right.y).toBeCloseTo(target.y, 3);
      expect(holdingShouldersArms(f).kiri).toEqual(LAP_POSE);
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
