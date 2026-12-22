import { describe, expect, it } from 'vitest';
import { armEnd, type Point } from './interactions';
import type { ArmPose } from './motion';
import { LAP_POSE, MOTHER_RIGHT_SHOULDER, SHOULDERS_REST_POSE } from './holdingShoulders';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM } from './towelMotion';
import {
  CHECK_FLIP_END,
  CHECK_FLIP_START,
  CHECK_LIFT_END,
  CHECK_REACH_FRAMES,
  CHILD_FOREARM,
  CHILD_LEFT_SHOULDER,
  CHILD_REST_ARM,
  CHILD_RIGHT_SHOULDER,
  CHILD_UPPER_ARM,
  SWAY_RIG,
  checkLift,
  checkReach,
  checkedChildArms,
  checkingHandsArms,
  childToMotherRig,
  childWrists,
  handFlip,
  handSway,
  supportTarget,
} from './checkingHands';

const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const step = (a: ArmPose, b: ArmPose): number => Math.max(Math.abs(a.bahu - b.bahu), Math.abs(a.siku - b.siku));

/** Where the hands are drawn: the left arm unmirrored, the right one mirrored around its shoulder. */
function childHands(elapsed: number): { left: Point; right: Point } {
  const arms = checkedChildArms(elapsed);
  const left = armEnd(CHILD_LEFT_SHOULDER, arms.kiri, CHILD_UPPER_ARM, CHILD_FOREARM);
  const rightEnd = armEnd(CHILD_RIGHT_SHOULDER, arms.kanan, CHILD_UPPER_ARM, CHILD_FOREARM);
  return { left, right: { x: 2 * CHILD_RIGHT_SHOULDER.x - rightEnd.x, y: rightEnd.y } };
}

function motherHand(elapsed: number): Point {
  const end = armEnd(MOTHER_RIGHT_SHOULDER, checkingHandsArms(elapsed).kanan, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  return { x: 2 * MOTHER_RIGHT_SHOULDER.x - end.x, y: end.y };
}

describe('checkingHands', () => {
  it('starts with both of them resting: the child arms hanging, Mother arms on her knees', () => {
    expect(checkedChildArms(0)).toEqual({ kiri: CHILD_REST_ARM, kanan: CHILD_REST_ARM });
    expect(checkingHandsArms(0)).toEqual({ kiri: SHOULDERS_REST_POSE, kanan: SHOULDERS_REST_POSE });
  });

  it('takes the hands first, then lifts them, then turns them over, one after the other', () => {
    expect(checkReach(CHECK_REACH_FRAMES)).toBe(1);
    expect(checkLift(CHECK_REACH_FRAMES)).toBe(0);
    expect(checkLift(CHECK_LIFT_END)).toBe(1);
    expect(handFlip(CHECK_LIFT_END)).toBe(0);
    expect(handFlip(CHECK_FLIP_START)).toBe(0);
    expect(handFlip(CHECK_FLIP_END)).toBe(1);
    expect(handFlip(CHECK_FLIP_END * 4)).toBe(1);
  });

  it('lifts the child hands from the waist up to chest height, towards Mother', () => {
    const low = childWrists(CHECK_REACH_FRAMES);
    const high = childWrists(CHECK_LIFT_END);
    expect(high.left.y).toBeLessThan(low.left.y - 30);
    expect(high.right.y).toBeLessThan(low.right.y - 30);
    expect(high.left.x).toBeLessThan(CHILD_LEFT_SHOULDER.x);
    // chest height: below the chin (about y 214 at the shoulders), above the belly
    expect(high.left.y).toBeGreaterThan(CHILD_LEFT_SHOULDER.y);
    expect(high.right.y).toBeLessThan(270);
  });

  it('puts the child hands exactly where they should be once Mother holds them', () => {
    for (let f = CHECK_REACH_FRAMES; f < 400; f += 7) {
      const drawn = childHands(f);
      const wanted = childWrists(f);
      expect(distance(drawn.left, wanted.left)).toBeLessThan(0.01);
      expect(distance(drawn.right, wanted.right)).toBeLessThan(0.01);
    }
  });

  it('keeps Mother right hand just under the child near hand, and her left one in her lap', () => {
    for (let f = CHECK_REACH_FRAMES; f < 400; f += 7) {
      const hand = motherHand(f);
      const target = supportTarget(f);
      expect(distance(hand, target)).toBeLessThan(0.01);
      const childWrist = childToMotherRig(childWrists(f).left);
      expect(hand.y).toBeGreaterThan(childWrist.y);
      expect(distance(hand, childWrist)).toBeLessThan(25);
      expect(checkingHandsArms(f).kiri).toEqual(LAP_POSE);
    }
  });

  it('holds the hands outside Mother kneeling body, in the gap between the two of them', () => {
    // Mother's kneeling upper body reaches about x 170 of her rig
    for (const f of [CHECK_REACH_FRAMES, CHECK_LIFT_END, CHECK_FLIP_END]) {
      expect(childToMotherRig(childWrists(f).left).x).toBeGreaterThan(185);
    }
  });

  it('only sways the hands a little, and not before they are turned over', () => {
    expect(handSway(0)).toBe(0);
    expect(handSway(CHECK_FLIP_END)).toBeCloseTo(0);
    for (let f = 0; f < 500; f += 5) expect(Math.abs(handSway(f))).toBeLessThanOrEqual(SWAY_RIG);
  });

  it('moves every arm gently, without jerks from frame to frame', () => {
    for (let f = 0; f < 400; f++) {
      const child = [checkedChildArms(f), checkedChildArms(f + 1)];
      const mother = [checkingHandsArms(f), checkingHandsArms(f + 1)];
      expect(step(child[0].kiri, child[1].kiri)).toBeLessThan(6);
      expect(step(child[0].kanan, child[1].kanan)).toBeLessThan(6);
      expect(step(mother[0].kanan, mother[1].kanan)).toBeLessThan(6);
      expect(step(mother[0].kiri, mother[1].kiri)).toBeLessThan(6);
      expect(Math.abs(handFlip(f + 1) - handFlip(f))).toBeLessThan(0.06);
    }
  });
});
