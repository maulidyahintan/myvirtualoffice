import { describe, expect, it } from 'vitest';
import {
  BOAT_END_FRAME,
  BOAT_HOLD_ARM,
  BOAT_LIFT_FRAMES,
  BOAT_PLACE_ARM,
  BOAT_RELEASE_FRAME,
  BOAT_START_FRAMES,
  KNEE_REST_ARM,
  PLACED_BOAT_POINT,
  boatArms,
  boatLook,
  frontHandItemPoint,
  isBoatPlaced,
} from './holdingPaperBoat';

const LOOKING_FRAME = BOAT_START_FRAMES + BOAT_LIFT_FRAMES + 20;
/** The child rig's chest centre and the top of the pillow beside him (rig px). */
const CHEST_X = 120;
const PILLOW_LEFT_X = 190;

describe('holding the get-well paper boat', () => {
  it('starts with both hands resting on the knees', () => {
    const { kiri, kanan } = boatArms(0, 0);
    expect(kiri).toEqual(KNEE_REST_ARM);
    expect(kanan).toEqual(KNEE_REST_ARM);
  });

  it('holds the boat up in both hands in front of the chest while looking at it', () => {
    const { kiri, kanan } = boatArms(LOOKING_FRAME, 0);
    expect(kiri.bahu).toBeCloseTo(BOAT_HOLD_ARM.bahu, 5);
    expect(kanan.siku).toBeCloseTo(BOAT_HOLD_ARM.siku, 5);
    const boat = frontHandItemPoint(kanan);
    expect(Math.abs(boat.x - CHEST_X)).toBeLessThan(15);
    expect(boatLook(LOOKING_FRAME).gazeY).toBeGreaterThan(0.5);
  });

  it('sways the held boat only gently, a degree or two', () => {
    for (let f = 0; f < 200; f += 7) expect(Math.abs(boatArms(LOOKING_FRAME, f).kanan.bahu - BOAT_HOLD_ARM.bahu)).toBeLessThanOrEqual(1.5);
  });

  it('lifts the boat smoothly without jumps from frame to frame', () => {
    for (let t = 1; t <= BOAT_END_FRAME + 10; t += 1) {
      const before = boatArms(t - 1, 0).kanan;
      const now = boatArms(t, 0).kanan;
      expect(Math.abs(now.bahu - before.bahu)).toBeLessThan(4);
      expect(Math.abs(now.siku - before.siku)).toBeLessThan(5);
    }
  });

  it('lets go of the boat exactly where the hand set it down beside the pillow', () => {
    const atRelease = boatArms(BOAT_RELEASE_FRAME, 0).kanan;
    expect(atRelease).toEqual(BOAT_PLACE_ARM);
    expect(frontHandItemPoint(atRelease)).toEqual(PLACED_BOAT_POINT);
    expect(PLACED_BOAT_POINT.x).toBeGreaterThan(PILLOW_LEFT_X);
  });

  it('keeps the boat in the hand until the release, then leaves it beside the pillow', () => {
    expect(isBoatPlaced(BOAT_RELEASE_FRAME - 1)).toBe(false);
    expect(isBoatPlaced(BOAT_RELEASE_FRAME)).toBe(true);
  });

  it('rests both empty hands back on the knees and keeps looking at the boat afterwards', () => {
    const { kiri, kanan } = boatArms(BOAT_END_FRAME + 30, 0);
    expect(kiri).toEqual(KNEE_REST_ARM);
    expect(kanan).toEqual(KNEE_REST_ARM);
    expect(boatLook(BOAT_END_FRAME + 30).gazeX).toBe(1);
  });
});
