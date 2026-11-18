import { describe, expect, it } from 'vitest';
import {
  FLAP_FRAMES,
  HOLD_FRAMES,
  LIFT_FRAMES,
  LIFTED_GRIP_Y,
  LOW_GRIP_Y,
  REST_GRIP_Y,
  SHAKE_END_FRAMES,
  elbowOutPose,
  fluffProgress,
  leftGrip,
  pillowArms,
  pillowBend,
  pillowGripY,
} from './pillowShake';

const LIFT_END = HOLD_FRAMES + LIFT_FRAMES;
const FLAP_END = LIFT_END + FLAP_FRAMES;

/** Where the hand of an unmirrored arm ends up (wrist), for checking the poses. */
function wrist(shoulder: { x: number; y: number }, bahu: number, siku: number) {
  const rad = (d: number) => (d * Math.PI) / 180;
  const elbow = { x: shoulder.x - Math.sin(rad(bahu)) * 50, y: shoulder.y + Math.cos(rad(bahu)) * 50 };
  return { x: elbow.x - Math.sin(rad(bahu + siku)) * 44, y: elbow.y + Math.cos(rad(bahu + siku)) * 44 };
}

describe('pillowGripY', () => {
  it('holds the pillow at the belly, lifts it to the chest, flaps it down once and settles back', () => {
    expect(pillowGripY(0)).toBe(REST_GRIP_Y);
    expect(pillowGripY(LIFT_END)).toBeCloseTo(LIFTED_GRIP_Y);
    expect(pillowGripY(FLAP_END)).toBeCloseTo(LOW_GRIP_Y);
    expect(pillowGripY(SHAKE_END_FRAMES - 0.001)).toBeCloseTo(REST_GRIP_Y, 1);
  });

  it('moves smoothly, never more than a few pixels per frame', () => {
    for (let f = 1; f < SHAKE_END_FRAMES + 60; f++) expect(Math.abs(pillowGripY(f) - pillowGripY(f - 1))).toBeLessThan(3);
  });

  it('only breathes gently once the shake is over', () => {
    for (let f = SHAKE_END_FRAMES; f < SHAKE_END_FRAMES + 200; f++) expect(Math.abs(pillowGripY(f) - REST_GRIP_Y)).toBeLessThanOrEqual(1.5);
  });
});

describe('pillowBend', () => {
  it('is flat while held still before and after the shake', () => {
    expect(pillowBend(0)).toBe(0);
    expect(pillowBend(SHAKE_END_FRAMES + 30)).toBe(0);
  });

  it('bulges up while flapping down, then swings on and calms', () => {
    expect(pillowBend(LIFT_END + FLAP_FRAMES / 2)).toBeCloseTo(-1);
    expect(pillowBend(FLAP_END + 10)).toBeGreaterThan(0);
    for (let f = 0; f < SHAKE_END_FRAMES + 30; f++) expect(Math.abs(pillowBend(f))).toBeLessThanOrEqual(1);
  });
});

describe('fluffProgress', () => {
  it('shows fluffs only for a short while after the flap', () => {
    expect(fluffProgress(FLAP_END - 1)).toBeNull();
    expect(fluffProgress(FLAP_END)).toBe(0);
    expect(fluffProgress(FLAP_END + 200)).toBeNull();
  });
});

describe('pillowArms', () => {
  it('puts both hands on the pillow corners throughout the shake', () => {
    for (let f = 0; f < SHAKE_END_FRAMES; f += 5) {
      const { kiri } = pillowArms(f);
      const hand = wrist({ x: 76, y: 216 }, kiri.bahu, kiri.siku);
      expect(hand.x).toBeCloseTo(leftGrip(f).x, 0);
      expect(hand.y).toBeCloseTo(leftGrip(f).y, 0);
    }
  });

  it('uses the same pose for both arms, the rig being symmetric', () => {
    const { kiri, kanan } = pillowArms(40);
    expect(kanan).toEqual(kiri);
  });

  it('bends the elbows outwards, away from the body', () => {
    expect(elbowOutPose({ x: 76, y: 216 }, { x: 62, y: 268 }).bahu).toBeGreaterThan(0);
  });
});
