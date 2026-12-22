import { describe, expect, it } from 'vitest';
import { CROUCH_DEPTH_PX, CROUCH_DOWN_END } from './puttingToysAway';
import { rightArmGrip } from './stackingBlocks';
import {
  CAT_LEAN_DEG,
  GIGGLE_BOB_PX,
  GIGGLE_SOFT_SHARE,
  REACH_END,
  RETURN_LIFT_PX,
  STROKE_CYCLE_FRAMES,
  STROKE_FROM,
  STROKE_SHARE,
  STROKE_TO,
  catLeanDeg,
  dropletShine,
  giggleStrength,
  petCrouchPx,
  petLook,
  pettingArms,
  strokeHand,
} from './pettingCat';

const STROKE_END = REACH_END + STROKE_CYCLE_FRAMES * STROKE_SHARE;
const CLOSE_PX = 1.5;

describe('petCrouchPx', () => {
  it('starts standing, sinks into a full squat and stays there', () => {
    expect(petCrouchPx(0)).toBe(0);
    expect(petCrouchPx(CROUCH_DOWN_END)).toBeCloseTo(CROUCH_DEPTH_PX);
    expect(petCrouchPx(CROUCH_DOWN_END + 10 * STROKE_CYCLE_FRAMES)).toBeCloseTo(CROUCH_DEPTH_PX);
  });
});

describe('strokeHand', () => {
  it('reaches the neck of Mochi once the reach is over', () => {
    expect(strokeHand(REACH_END)).toEqual(STROKE_FROM);
  });

  it('strokes down the back to its end, then returns to the neck for the next stroke', () => {
    const end = strokeHand(STROKE_END);
    expect(end.x).toBeCloseTo(STROKE_TO.x);
    expect(end.y).toBeCloseTo(STROKE_TO.y);
    const next = strokeHand(REACH_END + STROKE_CYCLE_FRAMES);
    expect(next.x).toBeCloseTo(STROKE_FROM.x);
    expect(next.y).toBeCloseTo(STROKE_FROM.y);
  });

  it('lifts the hand off the fur while floating back to the neck', () => {
    const middleOfReturn = REACH_END + STROKE_CYCLE_FRAMES * (STROKE_SHARE + (1 - STROKE_SHARE) / 2);
    const lineY = (STROKE_FROM.y + STROKE_TO.y) / 2;
    expect(strokeHand(middleOfReturn).y).toBeLessThan(lineY - RETURN_LIFT_PX / 2);
  });

  it('reaches out without a jerk, a few pixels per frame at most', () => {
    for (let f = 1; f <= REACH_END; f++) {
      const a = strokeHand(f - 1);
      const b = strokeHand(f);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(6);
    }
  });

  it('strokes slowly, never faster than a gentle 2.5 pixels per frame', () => {
    for (let f = REACH_END + 1; f < REACH_END + 3 * STROKE_CYCLE_FRAMES; f++) {
      const a = strokeHand(f - 1);
      const b = strokeHand(f);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(2.5);
    }
  });
});

describe('pettingArms', () => {
  it('puts the front hand exactly on the stroking point, the squat included', () => {
    for (const f of [REACH_END, REACH_END + 20, STROKE_END, REACH_END + 60]) {
      const grip = rightArmGrip(pettingArms(f).kanan);
      const hand = strokeHand(f);
      expect(Math.hypot(grip.x - hand.x, grip.y - (hand.y - petCrouchPx(f)))).toBeLessThan(CLOSE_PX);
    }
  });

  it('rests the back hand on the knee in the squat', () => {
    expect(pettingArms(REACH_END).kiri.siku).toBeLessThan(-40);
  });
});

describe('giggle and look', () => {
  it('giggles fully while squatting down and more softly once stroking', () => {
    expect(giggleStrength(0)).toBe(1);
    expect(giggleStrength(REACH_END)).toBeCloseTo(GIGGLE_SOFT_SHARE);
  });

  it('keeps the giggle bob small', () => {
    for (let f = 0; f < 120; f++) expect(Math.abs(petLook(0, f).headDropPx)).toBeLessThanOrEqual(GIGGLE_BOB_PX);
  });

  it('looks down at Mochi at his right once squatting', () => {
    const look = petLook(REACH_END, 0);
    expect(look.gazeX).toBeGreaterThan(0);
    expect(look.gazeY).toBeGreaterThan(0);
  });
});

describe('catLeanDeg', () => {
  it('stays upright until the hand arrives, then leans into the stroke and back', () => {
    expect(catLeanDeg(REACH_END - 1)).toBe(0);
    expect(catLeanDeg(REACH_END + STROKE_CYCLE_FRAMES / 2)).toBeCloseTo(CAT_LEAN_DEG);
    expect(Math.abs(catLeanDeg(REACH_END + STROKE_CYCLE_FRAMES - 1))).toBeLessThan(1);
  });
});

describe('dropletShine', () => {
  it('glistens slowly without ever disappearing', () => {
    for (let f = 1; f < 200; f++) {
      expect(dropletShine(f)).toBeGreaterThan(0.5);
      expect(Math.abs(dropletShine(f) - dropletShine(f - 1))).toBeLessThan(0.02);
    }
  });
});
