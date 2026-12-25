import { describe, expect, it } from 'vitest';
import { armEnd } from './interactions';
import { LEFT_SHOULDER, RIGHT_SHOULDER } from './givingMedicine';
import { MOTHER_FOREARM, MOTHER_UPPER_ARM } from './towelMotion';
import {
  BRUSH_HEAD_OFFSET,
  FLICK_DROP_RIG,
  FLICK_FRAMES,
  FLICK_START,
  FOLDED_POSE,
  GIVE_BOB_RIG,
  GIVE_START,
  GIVE_UPRIGHT_DEG,
  GIVEN,
  LIFTED_HAND,
  RUB_END,
  RUB_START,
  RUB_STROKE_RIG,
  RUBBING_FINGERS,
  TAP_FADE_FRAMES,
  TAP_WATER_X,
  brushHand,
  brushTiltDeg,
  childHand,
  cleanSparkle,
  flickAmount,
  lookingDown,
  pasteLeft,
  shakenDrop,
  tapFlow,
  toothbrushArms,
} from './washingToothbrush';

/** Where the brush hand is on screen: the right arm is mirrored around its shoulder. */
function drawnBrushHand(elapsed: number) {
  const end = armEnd(RIGHT_SHOULDER, toothbrushArms(elapsed).kanan, MOTHER_UPPER_ARM, MOTHER_FOREARM);
  return { x: 2 * RIGHT_SHOULDER.x - end.x, y: end.y };
}

const RUBBING_MIDDLE = (RUB_START + RUB_END) / 2;

describe('washingToothbrush', () => {
  it("places the child's hand to the right of Mother, within reach of her standing arm", () => {
    const hand = childHand();
    expect(hand.x).toBeGreaterThan(RIGHT_SHOULDER.x);
    expect(Math.hypot(hand.x - RIGHT_SHOULDER.x, hand.y - RIGHT_SHOULDER.y)).toBeLessThan(MOTHER_UPPER_ARM + MOTHER_FOREARM);
  });

  it('starts with both hands folded in front of her', () => {
    expect(toothbrushArms(0)).toEqual({ kiri: FOLDED_POSE, kanan: FOLDED_POSE });
  });

  it('holds the brush head right under the running tap while rubbing', () => {
    const hand = drawnBrushHand(RUBBING_MIDDLE);
    expect(hand.x + BRUSH_HEAD_OFFSET.x).toBeCloseTo(TAP_WATER_X);
    expect(tapFlow(RUBBING_MIDDLE)).toBe(1);
  });

  it('slides the left fingertips slowly along the bristles, never far from them', () => {
    for (let f = RUB_START; f < RUB_END; f++) {
      const fingers = armEnd(LEFT_SHOULDER, toothbrushArms(f).kiri, MOTHER_UPPER_ARM, MOTHER_FOREARM);
      expect(Math.abs(fingers.x - RUBBING_FINGERS.x)).toBeLessThanOrEqual(RUB_STROKE_RIG + 0.01);
      expect(fingers.y).toBeCloseTo(RUBBING_FINGERS.y);
    }
  });

  it('rubs the leftover toothpaste away until the bristles are clean and sparkle', () => {
    expect(pasteLeft(RUB_START)).toBe(1);
    expect(pasteLeft(RUBBING_MIDDLE)).toBeGreaterThan(0);
    expect(pasteLeft(RUB_END)).toBe(0);
    expect(cleanSparkle(RUB_START)).toBe(0);
    expect(cleanSparkle(FLICK_START)).toBe(1);
  });

  it('closes the tap softly once the brush is clean', () => {
    expect(tapFlow(RUB_END + TAP_FADE_FRAMES / 2)).toBeGreaterThan(0);
    expect(tapFlow(RUB_END + TAP_FADE_FRAMES)).toBe(0);
    expect(tapFlow(GIVEN)).toBe(0);
  });

  it('shakes the lifted brush exactly once, dipping it a little and shedding a few drops', () => {
    expect(brushHand(FLICK_START)).toEqual(LIFTED_HAND);
    expect(flickAmount(FLICK_START + FLICK_FRAMES / 2)).toBeCloseTo(1);
    expect(brushHand(FLICK_START + FLICK_FRAMES / 2).y).toBeCloseTo(LIFTED_HAND.y + FLICK_DROP_RIG);
    expect(brushTiltDeg(FLICK_START + FLICK_FRAMES / 2)).toBeLessThan(0);
    expect(flickAmount(FLICK_START + FLICK_FRAMES)).toBeCloseTo(0);
    expect(flickAmount(GIVEN)).toBe(0);
    expect(shakenDrop(FLICK_START, 0).opacity).toBe(0);
    expect(shakenDrop(FLICK_START + FLICK_FRAMES, 0).opacity).toBeGreaterThan(0);
    expect(shakenDrop(GIVEN, 0).opacity).toBe(0);
  });

  it('holds the brush out upright at the child and keeps it there', () => {
    expect(brushTiltDeg(GIVE_START)).toBe(0);
    expect(brushTiltDeg(GIVEN)).toBeCloseTo(GIVE_UPRIGHT_DEG);
    const target = childHand();
    for (const f of [GIVEN, GIVEN + 60, GIVEN + 300]) {
      const hand = drawnBrushHand(f);
      expect(hand.x).toBeCloseTo(target.x);
      expect(Math.abs(hand.y - target.y)).toBeLessThanOrEqual(GIVE_BOB_RIG + 0.01);
    }
  });

  it('folds the left hand back once it has let go of the brush', () => {
    expect(toothbrushArms(GIVEN).kiri).toEqual(FOLDED_POSE);
  });

  it('looks down at the brush while washing and up again to hand it over', () => {
    expect(lookingDown(RUBBING_MIDDLE)).toBe(1);
    expect(lookingDown(GIVEN)).toBe(0);
  });

  it('moves the brush gently, never more than a few rig units per frame', () => {
    for (let f = 0; f < GIVEN + 120; f++) {
      const a = brushHand(f);
      const b = brushHand(f + 1);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(5);
    }
  });
});
