import { describe, expect, it } from 'vitest';
import {
  HIP_ARM,
  POINT_ARM,
  POINT_NUDGE_DEG,
  RAISE_FRAMES,
  SHOULDER_RAISE_PX,
  annoyedPointingArms,
  annoyedShoulderRaisePx,
} from './stompingPointingAtCat';
import { STAMP_LIFT_FRAMES, STAMP_START_FRAMES } from './stompingArmsCrossed';

const UPPER_ARM_PX = 50;
const FOREARM_PX = 44;
const BACK_SHOULDER = { x: 76, y: 216 };
const FRONT_SHOULDER = { x: 164, y: 216 };
const BODY_CENTRE_X = 120;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Where the elbow and hand end up for an arm pose (the front arm is mirrored). */
function jointsAt(shoulder: { x: number; y: number }, pose: { bahu: number; siku: number }, mirrored: boolean) {
  const side = mirrored ? -1 : 1;
  const elbow = { x: shoulder.x - side * UPPER_ARM_PX * Math.sin(rad(pose.bahu)), y: shoulder.y + UPPER_ARM_PX * Math.cos(rad(pose.bahu)) };
  const total = pose.bahu + pose.siku;
  return { elbow, hand: { x: elbow.x - side * FOREARM_PX * Math.sin(rad(total)), y: elbow.y + FOREARM_PX * Math.cos(rad(total)) } };
}

describe('annoyedPointingArms', () => {
  it('starts with the arms hanging and reaches the pointing pose within the raise time', () => {
    expect(annoyedPointingArms(0).kanan.bahu).toBeLessThan(POINT_ARM.bahu / 2);
    const raised = annoyedPointingArms(RAISE_FRAMES);
    expect(raised.kanan).toEqual(POINT_ARM);
    expect(raised.kiri).toEqual(HIP_ARM);
  });

  it('points the front hand out to the screen right and down towards the floor, where Mochi sits', () => {
    const { elbow, hand } = jointsAt(FRONT_SHOULDER, POINT_ARM, true);
    expect(hand.x).toBeGreaterThan(FRONT_SHOULDER.x + 70);
    expect(hand.x).toBeGreaterThan(elbow.x);
    expect(hand.y).toBeGreaterThan(elbow.y);
  });

  it('rests the back fist on the hip with the elbow sticking out to the side', () => {
    const { elbow, hand } = jointsAt(BACK_SHOULDER, HIP_ARM, false);
    expect(elbow.x).toBeLessThan(BACK_SHOULDER.x - 20);
    expect(hand.x).toBeGreaterThan(elbow.x);
    expect(hand.x).toBeLessThan(BODY_CENTRE_X);
    expect(hand.y).toBeGreaterThan(270);
    expect(hand.y).toBeLessThan(305);
  });

  it('lifts the pointing hand a little at the top of each stamp, then lets it settle', () => {
    for (const start of STAMP_START_FRAMES) {
      expect(annoyedPointingArms(start + STAMP_LIFT_FRAMES).kanan.bahu).toBeCloseTo(POINT_ARM.bahu + POINT_NUDGE_DEG);
    }
    expect(annoyedPointingArms(500).kanan).toEqual(POINT_ARM);
  });

  it('moves the arms gently, never more than a few degrees per frame', () => {
    for (let frame = 1; frame < 120; frame++) {
      const before = annoyedPointingArms(frame - 1);
      const now = annoyedPointingArms(frame);
      expect(Math.abs(now.kanan.bahu - before.kanan.bahu)).toBeLessThanOrEqual(8);
      expect(Math.abs(now.kiri.siku - before.kiri.siku)).toBeLessThanOrEqual(12);
    }
  });
});

describe('annoyedShoulderRaisePx', () => {
  it('raises the tense shoulders smoothly and then holds them up', () => {
    expect(annoyedShoulderRaisePx(0)).toBe(0);
    expect(annoyedShoulderRaisePx(RAISE_FRAMES / 2)).toBeCloseTo(SHOULDER_RAISE_PX / 2);
    expect(annoyedShoulderRaisePx(RAISE_FRAMES)).toBe(SHOULDER_RAISE_PX);
    expect(annoyedShoulderRaisePx(300)).toBe(SHOULDER_RAISE_PX);
  });
});
