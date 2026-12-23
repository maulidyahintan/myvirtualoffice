import { describe, expect, it } from 'vitest';
import type { ArmPose } from './motion';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM, TOWEL_SHOULDER } from './towelMotion';
import {
  LAP_REST_POSE,
  STROKE_PERIOD_FRAMES,
  STROKE_REACH_FRAMES,
  STROKE_REST_POSE,
  childToMother,
  strokeArm,
  strokeArms,
  strokeLift,
  strokePosition,
  strokeReach,
  strokeTargetOnChild,
} from './strokingChildHead';

const SITTING_DROP = 80;
const toRadians = (degrees: number): number => (degrees * Math.PI) / 180;

/** Where Mother's right (mirrored) hand ends up on stage for a pose, outside her sitting drop. */
function rightHand(pose: ArmPose): { x: number; y: number } {
  const elbow = { x: TOWEL_SHOULDER.x - Math.sin(toRadians(pose.bahu)) * MOTHER_UPPER_ARM, y: TOWEL_SHOULDER.y + Math.cos(toRadians(pose.bahu)) * MOTHER_UPPER_ARM };
  const forearm = toRadians(pose.bahu + pose.siku);
  const hand = { x: elbow.x - Math.sin(forearm) * MOTHER_FOREARM, y: elbow.y + Math.cos(forearm) * MOTHER_FOREARM };
  return { x: 2 * TOWEL_SHOULDER.x - hand.x, y: hand.y + SITTING_DROP };
}

describe('strokeReach', () => {
  it('brings the hand smoothly from her lap to his head, then keeps it there', () => {
    expect(strokeReach(0)).toBe(0);
    expect(strokeReach(STROKE_REACH_FRAMES / 2)).toBeCloseTo(0.5);
    expect(strokeReach(STROKE_REACH_FRAMES)).toBe(1);
    expect(strokeReach(STROKE_REACH_FRAMES * 10)).toBe(1);
  });
});

describe('strokePosition', () => {
  it('starts at the crown, reaches the forehead halfway through a stroke and comes back', () => {
    expect(strokePosition(STROKE_REACH_FRAMES)).toBeCloseTo(-1);
    expect(strokePosition(STROKE_REACH_FRAMES + STROKE_PERIOD_FRAMES / 2)).toBeCloseTo(1);
    expect(strokePosition(STROKE_REACH_FRAMES + STROKE_PERIOD_FRAMES)).toBeCloseTo(-1);
  });

  it('strokes again and again at the same slow pace', () => {
    const later = STROKE_REACH_FRAMES + 3 * STROKE_PERIOD_FRAMES + 20;
    expect(strokePosition(later)).toBeCloseTo(strokePosition(later - STROKE_PERIOD_FRAMES));
  });

  it('moves gently: the hand never travels more than a small step per frame', () => {
    for (let frame = 0; frame < STROKE_REACH_FRAMES + 2 * STROKE_PERIOD_FRAMES; frame++) {
      expect(Math.abs(strokePosition(frame + 1) - strokePosition(frame))).toBeLessThan(0.07);
    }
  });
});

describe('strokeLift', () => {
  it('keeps the hand on the hair while stroking forwards and lifts it softly on the way back', () => {
    expect(strokeLift(STROKE_REACH_FRAMES + STROKE_PERIOD_FRAMES / 4)).toBe(0);
    expect(strokeLift(STROKE_REACH_FRAMES + (3 * STROKE_PERIOD_FRAMES) / 4)).toBeCloseTo(1);
    expect(strokeLift(STROKE_REACH_FRAMES)).toBeCloseTo(0);
  });
});

describe('strokeTargetOnChild', () => {
  it('follows the round head: a little lower at both ends of the stroke than in the middle', () => {
    const crown = strokeTargetOnChild(STROKE_REACH_FRAMES);
    const middle = strokeTargetOnChild(STROKE_REACH_FRAMES + STROKE_PERIOD_FRAMES / 4);
    const forehead = strokeTargetOnChild(STROKE_REACH_FRAMES + STROKE_PERIOD_FRAMES / 2);
    expect(crown.x).toBeLessThan(middle.x);
    expect(middle.x).toBeLessThan(forehead.x);
    expect(middle.y).toBeLessThan(crown.y);
    expect(middle.y).toBeLessThan(forehead.y);
  });
});

describe('strokeArm', () => {
  it('hangs relaxed at her side before reaching', () => {
    expect(strokeArm(0)).toEqual(STROKE_REST_POSE);
  });

  it("puts her right hand on the child's head all through the stroke", () => {
    for (let frame = STROKE_REACH_FRAMES; frame < STROKE_REACH_FRAMES + STROKE_PERIOD_FRAMES; frame += 8) {
      const hand = rightHand(strokeArm(frame));
      const target = childToMother(strokeTargetOnChild(frame));
      expect(hand.x).toBeCloseTo(target.x, 0);
      expect(hand.y).toBeCloseTo(target.y, 0);
    }
  });

  it('reaches to her right, towards the child lying beside her', () => {
    const hand = rightHand(strokeArm(STROKE_REACH_FRAMES));
    expect(hand.x).toBeGreaterThan(TOWEL_SHOULDER.x);
  });
});

describe('strokeArms', () => {
  it('keeps the left hand resting in her lap while the right one strokes', () => {
    const frame = STROKE_REACH_FRAMES + 40;
    expect(strokeArms(frame).kiri).toEqual(LAP_REST_POSE);
    expect(strokeArms(frame).kanan).toEqual(strokeArm(frame));
  });
});
