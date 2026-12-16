import { describe, expect, it } from 'vitest';
import {
  BED,
  BED_RISE_PX,
  BED_SHIFT_X_PX,
  BLANKET_EDGE,
  DESCENT_FRAMES,
  FLOOR_GAZE_DOWN,
  GLANCE_CYCLE_FRAMES,
  STOOP_DEG,
  STOOP_HEAD_DUCK_PX,
  climbGlanceX,
  climbLook,
  climbOffset,
  climbTransform,
  climbingArms,
  gripInRig,
  stoopAngle,
  trailingBlanketPath,
} from './climbingOffBed';
import { frontPalm } from './scratchingHead';

const FRONT_SHOULDER = { x: 164, y: 216 };

describe('climbing carefully off the bed', () => {
  it('starts up on the mattress edge, towards the bed', () => {
    expect(climbOffset(0)).toEqual({ x: BED_SHIFT_X_PX, lift: BED_RISE_PX });
  });

  it('stands on the floor where the descent ends and stays there', () => {
    expect(climbOffset(DESCENT_FRAMES)).toEqual({ x: 0, lift: 0 });
    expect(climbOffset(DESCENT_FRAMES * 3)).toEqual({ x: 0, lift: 0 });
  });

  it('starts on top of the mattress, not inside it', () => {
    expect(392 - climbOffset(0).lift).toBeLessThanOrEqual(BED.mattressTop + 2);
  });

  it('comes down slowly, never moving more than a few pixels per frame', () => {
    for (let f = 1; f <= DESCENT_FRAMES; f++) {
      const before = climbOffset(f - 1);
      const now = climbOffset(f);
      expect(Math.abs(now.lift - before.lift)).toBeLessThan(3);
      expect(Math.abs(now.x - before.x)).toBeLessThan(3);
    }
  });

  it('only goes down and towards the floor, never back up', () => {
    for (let f = 1; f <= DESCENT_FRAMES; f++) {
      expect(climbOffset(f).lift).toBeLessThanOrEqual(climbOffset(f - 1).lift);
      expect(climbOffset(f).x).toBeLessThanOrEqual(climbOffset(f - 1).x);
    }
  });

  it('eases into a small stoop and holds it', () => {
    expect(stoopAngle(0)).toBeCloseTo(0);
    expect(stoopAngle(DESCENT_FRAMES)).toBeCloseTo(STOOP_DEG);
    expect(Math.abs(STOOP_DEG)).toBeLessThan(12);
  });

  it('moves the body with a shift, a lift and a stoop over the feet', () => {
    expect(climbTransform(DESCENT_FRAMES)).toBe(`translate(0 0) rotate(${STOOP_DEG} 120 392)`);
  });

  it('glances left, then right, then back down at the floor in every round', () => {
    expect(climbGlanceX(0)).toBe(0);
    expect(climbGlanceX(25)).toBe(-1);
    expect(climbGlanceX(63)).toBe(1);
    expect(climbGlanceX(GLANCE_CYCLE_FRAMES - 4)).toBe(0);
    expect(climbGlanceX(GLANCE_CYCLE_FRAMES + 25)).toBe(-1);
  });

  it('turns the eyes smoothly, without jumps', () => {
    for (let f = 1; f <= GLANCE_CYCLE_FRAMES * 2; f++) {
      expect(Math.abs(climbGlanceX(f) - climbGlanceX(f - 1))).toBeLessThan(0.15);
    }
  });

  it('watches the floor between the glances and ducks the head with the stoop', () => {
    const look = climbLook(GLANCE_CYCLE_FRAMES);
    expect(look.gazeY).toBeCloseTo(FLOOR_GAZE_DOWN);
    expect(look.headDuckPx).toBeCloseTo(STOOP_HEAD_DUCK_PX);
    expect(climbLook(25).gazeY).toBe(0);
  });

  it('tilts the head towards the side being glanced at', () => {
    expect(climbLook(25).headTiltDeg).toBeLessThan(0);
    expect(climbLook(63).headTiltDeg).toBeGreaterThan(0);
  });

  it('keeps the front hand on the blanket corner beside the hip', () => {
    const palm = frontPalm(climbingArms(0).kanan, FRONT_SHOULDER);
    expect(palm.x).toBeCloseTo(196, 0);
    expect(palm.y).toBeCloseTo(298, 0);
  });

  it('holds the back arm out a little for balance', () => {
    const back = climbingArms(0).kiri;
    expect(back.bahu).toBeGreaterThan(15);
    expect(back.bahu).toBeLessThan(35);
  });

  it('carries the hand down with the body on the way to the floor', () => {
    expect(gripInRig(0).y).toBeLessThan(gripInRig(DESCENT_FRAMES).y);
    expect(gripInRig(0).x).toBeGreaterThan(gripInRig(DESCENT_FRAMES).x);
  });

  it('trails the blanket from the mattress edge to the hand', () => {
    const hand = gripInRig(DESCENT_FRAMES);
    const path = trailingBlanketPath(DESCENT_FRAMES);
    expect(path.startsWith(`M${BLANKET_EDGE.x} ${BLANKET_EDGE.y} Q`)).toBe(true);
    expect(path.endsWith(`${hand.x} ${hand.y}`)).toBe(true);
  });
});
