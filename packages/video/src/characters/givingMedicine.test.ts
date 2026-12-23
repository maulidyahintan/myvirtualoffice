import { describe, expect, it } from 'vitest';
import { armEnd } from './interactions';
import {
  LAP_POSE,
  LEFT_SHOULDER,
  LIFT_FRAMES,
  OFFER_BOB_RIG,
  OFFER_FRAMES,
  OFFER_START,
  POUR_BOTTLE_HAND,
  POUR_FRAMES,
  POUR_SPOON_HAND,
  POUR_START,
  POUR_TILT_DEG,
  RIGHT_SHOULDER,
  SPOON_BOWL_OFFSET,
  bottleTilt,
  childMouth,
  medicineArms,
  offerReach,
  spoonFill,
  spoonHand,
  syrupStream,
} from './givingMedicine';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM } from './towelMotion';

const FULLY_OFFERED = OFFER_START + OFFER_FRAMES;

/** Where the spoon hand is on screen: the right arm is mirrored around its shoulder. */
function drawnSpoonHand(elapsed: number) {
  const end = armEnd(RIGHT_SHOULDER, medicineArms(elapsed).kanan, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  return { x: 2 * RIGHT_SHOULDER.x - end.x, y: end.y };
}

describe('givingMedicine', () => {
  it("places the child's mouth to the right of Mother, within reach of her seated arm", () => {
    const mouth = childMouth();
    expect(mouth.x).toBeGreaterThan(RIGHT_SHOULDER.x);
    expect(Math.hypot(mouth.x - SPOON_BOWL_OFFSET.x - RIGHT_SHOULDER.x, mouth.y - RIGHT_SHOULDER.y)).toBeLessThan(MOTHER_UPPER_ARM + MOTHER_FOREARM);
  });

  it('starts with both hands resting on her lap', () => {
    expect(medicineArms(0)).toEqual({ kiri: LAP_POSE, kanan: LAP_POSE });
  });

  it('holds the bottle above the spoon in front of her chest while pouring', () => {
    const left = armEnd(LEFT_SHOULDER, medicineArms(POUR_START).kiri, MOTHER_UPPER_ARM, MOTHER_FOREARM);
    expect(left.x).toBeCloseTo(POUR_BOTTLE_HAND.x);
    expect(left.y).toBeCloseTo(POUR_BOTTLE_HAND.y);
    expect(drawnSpoonHand(POUR_START).x).toBeCloseTo(POUR_SPOON_HAND.x);
    expect(drawnSpoonHand(POUR_START).y).toBeCloseTo(POUR_SPOON_HAND.y);
    expect(POUR_BOTTLE_HAND.y).toBeLessThan(POUR_SPOON_HAND.y);
  });

  it('tips the bottle only after lifting it, fully while pouring, and stands it up again before offering', () => {
    expect(bottleTilt(LIFT_FRAMES)).toBe(0);
    expect(bottleTilt(POUR_START)).toBeCloseTo(POUR_TILT_DEG);
    expect(bottleTilt(POUR_START + POUR_FRAMES / 2)).toBeCloseTo(POUR_TILT_DEG);
    expect(bottleTilt(OFFER_START)).toBeCloseTo(0);
  });

  it('lets the syrup flow only while the bottle is tipped, filling the spoon gradually', () => {
    expect(syrupStream(POUR_START - 1)).toBe(0);
    expect(syrupStream(POUR_START + POUR_FRAMES / 2)).toBe(1);
    expect(syrupStream(OFFER_START)).toBe(0);
    expect(spoonFill(POUR_START)).toBe(0);
    expect(spoonFill(POUR_START + POUR_FRAMES / 2)).toBeCloseTo(0.5);
    expect(spoonFill(FULLY_OFFERED)).toBe(1);
  });

  it('brings the full spoon slowly to just in front of the mouth and keeps it there', () => {
    expect(offerReach(OFFER_START)).toBe(0);
    expect(offerReach(OFFER_START + OFFER_FRAMES / 2)).toBeCloseTo(0.5);
    const mouth = childMouth();
    const hand = drawnSpoonHand(FULLY_OFFERED);
    expect(hand.x + SPOON_BOWL_OFFSET.x).toBeCloseTo(mouth.x);
    expect(Math.abs(hand.y + SPOON_BOWL_OFFSET.y - mouth.y)).toBeLessThanOrEqual(OFFER_BOB_RIG + 0.01);
  });

  it('moves the spoon gently, never more than a few rig units per frame', () => {
    for (let f = 0; f < FULLY_OFFERED + 120; f++) {
      const a = spoonHand(f);
      const b = spoonHand(f + 1);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(5);
    }
  });

  it('puts the bottle back on her lap once the spoon is offered', () => {
    expect(medicineArms(FULLY_OFFERED).kiri).toEqual(LAP_POSE);
  });
});
