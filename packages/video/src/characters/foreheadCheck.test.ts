import { describe, expect, it } from 'vitest';
import { armEnd, type Point } from './interactions';
import type { ArmPose } from './motion';
import { LAP_POSE, MOTHER_RIGHT_SHOULDER, SHOULDERS_REST_POSE } from './holdingShoulders';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM } from './towelMotion';
import {
  BREATH_RIG,
  FOREHEAD_CHILD_OFFSET_RIG,
  FOREHEAD_REACH_FRAMES,
  FOREHEAD_TOUCH_END,
  breathSway,
  checkingForeheadArms,
  childForehead,
  foreheadHandTarget,
  foreheadReach,
  foreheadTouch,
  hoverPoint,
} from './foreheadCheck';

const ARM_LENGTH = MOTHER_UPPER_ARM + MOTHER_FOREARM;
const distance = (a: Point, b: Point): number => Math.hypot(a.x - b.x, a.y - b.y);
const step = (a: ArmPose, b: ArmPose): number => Math.max(Math.abs(a.bahu - b.bahu), Math.abs(a.siku - b.siku));

/** Where Mother's right hand is on screen (the right arm is drawn mirrored around its shoulder). */
function rightHand(elapsed: number): Point {
  const end = armEnd(MOTHER_RIGHT_SHOULDER, checkingForeheadArms(elapsed).kanan, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  return { x: 2 * MOTHER_RIGHT_SHOULDER.x - end.x, y: end.y };
}

describe('foreheadCheck', () => {
  it("places the child clear of Mother's kneeling body, its forehead within reach of her right arm", () => {
    const forehead = childForehead();
    expect(FOREHEAD_CHILD_OFFSET_RIG).toBeGreaterThanOrEqual(140);
    expect(forehead.x).toBeGreaterThan(MOTHER_RIGHT_SHOULDER.x + 40);
    expect(forehead.y).toBeLessThan(MOTHER_RIGHT_SHOULDER.y);
    expect(distance(MOTHER_RIGHT_SHOULDER, forehead)).toBeLessThan(ARM_LENGTH);
  });

  it('hovers beside the face, towards Mother and a little lower, before touching the forehead', () => {
    const hover = hoverPoint();
    const forehead = childForehead();
    expect(hover.x).toBeLessThan(forehead.x);
    expect(hover.y).toBeGreaterThan(forehead.y);
  });

  it('starts with both arms resting, then brings the hand up and lays it on the forehead in turn', () => {
    expect(checkingForeheadArms(0)).toEqual({ kiri: SHOULDERS_REST_POSE, kanan: SHOULDERS_REST_POSE });
    expect(foreheadTouch(FOREHEAD_REACH_FRAMES)).toBe(0);
    expect(foreheadReach(FOREHEAD_REACH_FRAMES)).toBe(1);
    expect(foreheadTouch(FOREHEAD_TOUCH_END)).toBe(1);
  });

  it('brings the hand exactly beside the face, then onto the forehead', () => {
    const hover = rightHand(FOREHEAD_REACH_FRAMES);
    expect(hover.x).toBeCloseTo(hoverPoint().x, 3);
    expect(hover.y).toBeCloseTo(hoverPoint().y, 3);
    const touching = rightHand(FOREHEAD_TOUCH_END);
    expect(touching.x).toBeCloseTo(childForehead().x, 3);
    expect(touching.y).toBeCloseTo(childForehead().y, 3);
  });

  it('keeps the hand on the forehead, only rising and falling softly, while the left hand rests in her lap', () => {
    expect(breathSway(FOREHEAD_TOUCH_END)).toBeCloseTo(0);
    for (let f = FOREHEAD_TOUCH_END; f < 400; f += 7) {
      const hand = rightHand(f);
      const target = foreheadHandTarget(f);
      expect(hand.x).toBeCloseTo(target.x, 3);
      expect(hand.y).toBeCloseTo(target.y, 3);
      expect(distance(hand, childForehead())).toBeLessThanOrEqual(BREATH_RIG + 1e-6);
      expect(checkingForeheadArms(f).kiri).toEqual(LAP_POSE);
    }
  });

  it('moves both arms gently, without jerks from frame to frame', () => {
    for (let f = 0; f < 400; f++) {
      const now = checkingForeheadArms(f);
      const next = checkingForeheadArms(f + 1);
      expect(step(now.kiri, next.kiri)).toBeLessThan(6);
      expect(step(now.kanan, next.kanan)).toBeLessThan(6);
    }
  });
});
