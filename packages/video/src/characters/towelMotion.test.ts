import { describe, expect, it } from 'vitest';
import { armEnd } from './interactions';
import {
  DRIFT_RIG,
  MOTHER_FOREARM,
  MOTHER_UPPER_ARM,
  PAT_DEPTH_RIG,
  PAT_PERIOD_FRAMES,
  TOWEL_REACH_FRAMES,
  TOWEL_REST_POSE,
  TOWEL_SHOULDER,
  childCheek,
  patLift,
  reachPose,
  towelArm,
  towelArms,
  towelReach,
  towelTarget,
} from './towelMotion';

/** Where the towel hand is on screen: the right arm is mirrored around its shoulder. */
function towelHand(elapsed: number) {
  const end = armEnd(TOWEL_SHOULDER, towelArm(elapsed), MOTHER_UPPER_ARM, MOTHER_FOREARM);
  return { x: 2 * TOWEL_SHOULDER.x - end.x, y: end.y };
}

describe('towelMotion', () => {
  it('places the child cheek to the right of Mother and above her shoulder, within reach', () => {
    const cheek = childCheek();
    expect(cheek.x).toBeGreaterThan(TOWEL_SHOULDER.x);
    expect(cheek.y).toBeLessThan(TOWEL_SHOULDER.y);
    expect(Math.hypot(cheek.x - TOWEL_SHOULDER.x, cheek.y - TOWEL_SHOULDER.y)).toBeLessThan(MOTHER_UPPER_ARM + MOTHER_FOREARM);
  });

  it('brings the towel up smoothly from her side and then keeps it at the face', () => {
    expect(towelReach(0)).toBe(0);
    expect(towelReach(TOWEL_REACH_FRAMES / 2)).toBeCloseTo(0.5);
    expect(towelReach(TOWEL_REACH_FRAMES * 4)).toBe(1);
    expect(towelArm(0)).toEqual(TOWEL_REST_POSE);
  });

  it('starts patting only once the towel is on the cheek, one soft pat per period', () => {
    expect(patLift(0)).toBe(0);
    expect(patLift(TOWEL_REACH_FRAMES)).toBeCloseTo(0);
    expect(patLift(TOWEL_REACH_FRAMES + PAT_PERIOD_FRAMES / 2)).toBeCloseTo(1);
    expect(patLift(TOWEL_REACH_FRAMES + PAT_PERIOD_FRAMES)).toBeCloseTo(0);
  });

  it('keeps the towel near the cheek, lifting it only a little towards Mother', () => {
    const cheek = childCheek();
    for (let f = 0; f < 300; f += 3) {
      const target = towelTarget(f);
      expect(target.x).toBeLessThanOrEqual(cheek.x);
      expect(cheek.x - target.x).toBeLessThanOrEqual(PAT_DEPTH_RIG);
      expect(Math.abs(target.y - cheek.y)).toBeLessThanOrEqual(DRIFT_RIG);
    }
  });

  it('puts the hand holding the towel on the face once reached', () => {
    for (let f = TOWEL_REACH_FRAMES; f < 300; f += 7) {
      const hand = towelHand(f);
      const target = towelTarget(f);
      expect(hand.x).toBeCloseTo(target.x, 3);
      expect(hand.y).toBeCloseTo(target.y, 3);
    }
  });

  it('moves the arm gently, without jerks from frame to frame', () => {
    for (let f = 0; f < 300; f++) {
      const now = towelArm(f);
      const next = towelArm(f + 1);
      expect(Math.abs(next.bahu - now.bahu)).toBeLessThan(8);
      expect(Math.abs(next.siku - now.siku)).toBeLessThan(8);
    }
  });

  it('bends the elbow below the line from shoulder to hand', () => {
    const shoulder = { x: 0, y: 0 };
    const target = { x: -60, y: -50 };
    const pose = reachPose(shoulder, target, MOTHER_UPPER_ARM, MOTHER_FOREARM);
    const end = armEnd(shoulder, pose, MOTHER_UPPER_ARM, MOTHER_FOREARM);
    expect(end.x).toBeCloseTo(target.x, 3);
    expect(end.y).toBeCloseTo(target.y, 3);
    const elbowY = armEnd(shoulder, { bahu: pose.bahu, siku: 0 }, MOTHER_UPPER_ARM, 0).y;
    expect(elbowY).toBeGreaterThan(target.y);
  });

  it('stretches straight towards a target out of reach', () => {
    const pose = reachPose({ x: 0, y: 0 }, { x: 0, y: 500 }, MOTHER_UPPER_ARM, MOTHER_FOREARM);
    expect(pose.bahu).toBeCloseTo(0);
    expect(pose.siku).toBeCloseTo(0);
  });

  it('rests the other arm while the right one dries the face', () => {
    const arms = towelArms(TOWEL_REACH_FRAMES * 2);
    expect(arms.kanan).toEqual(towelArm(TOWEL_REACH_FRAMES * 2));
    expect(arms.kiri.bahu).toBeLessThan(arms.kanan.bahu);
  });
});
