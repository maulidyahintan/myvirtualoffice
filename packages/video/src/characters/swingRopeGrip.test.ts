import { describe, expect, it } from 'vitest';
import {
  FOREARM_TO_HAND_PX,
  LEAN_DEG,
  LEAN_IN_END_FRAME,
  LEAN_PIVOT,
  LOWER_GRIP,
  TUG_DEG,
  UPPER_ARM_PX,
  UPPER_GRIP,
  handPosition,
  heldRopeArms,
  leanShare,
  reachPose,
  ropeGripArms,
  ropeLean,
  ropeLook,
  toLeaningBody,
} from './swingRopeGrip';

const BACK_SHOULDER = { x: 76, y: 216 };
const FRONT_SHOULDER = { x: 164, y: 216 };

describe('leanShare', () => {
  it('leans in smoothly from 0 to 1 and then holds', () => {
    expect(leanShare(-3)).toBe(0);
    expect(leanShare(0)).toBe(0);
    expect(leanShare(LEAN_IN_END_FRAME / 2)).toBeCloseTo(0.5);
    expect(leanShare(LEAN_IN_END_FRAME)).toBe(1);
    expect(leanShare(400)).toBe(1);
  });
});

describe('ropeLean', () => {
  it('stands upright before grabbing the rope', () => {
    expect(ropeLean(0, 50)).toBe(0);
  });

  it('leans towards the rope and only tugs it a little, softly', () => {
    for (let f = 0; f < 200; f++) {
      expect(ropeLean(100, f)).toBeGreaterThanOrEqual(LEAN_DEG);
      expect(ropeLean(100, f)).toBeLessThanOrEqual(LEAN_DEG + TUG_DEG);
      expect(Math.abs(ropeLean(100, f + 1) - ropeLean(100, f))).toBeLessThan(0.2);
    }
  });
});

describe('toLeaningBody', () => {
  it('leaves the feet where they are and moves points of the scene against the lean', () => {
    expect(toLeaningBody(LEAN_PIVOT, 10)).toEqual(LEAN_PIVOT);
    const p = { x: 200, y: 230 };
    expect(toLeaningBody(p, 0)).toEqual(p);
    expect(toLeaningBody(p, 10).x).toBeLessThan(p.x);
  });
});

describe('reachPose', () => {
  it('puts the hand on a point within reach, for either arm', () => {
    const target = { x: 150, y: 240 };
    for (const [shoulder, mirrored] of [[BACK_SHOULDER, false], [FRONT_SHOULDER, true]] as const) {
      const hand = handPosition(shoulder, reachPose(shoulder, target, mirrored), mirrored);
      expect(hand.x).toBeCloseTo(target.x);
      expect(hand.y).toBeCloseTo(target.y);
    }
  });

  it('stretches towards a point out of reach without breaking the arm', () => {
    const pose = reachPose(BACK_SHOULDER, { x: 400, y: 216 }, false);
    const hand = handPosition(BACK_SHOULDER, pose, false);
    expect(Math.hypot(hand.x - BACK_SHOULDER.x, hand.y - BACK_SHOULDER.y)).toBeLessThanOrEqual(UPPER_ARM_PX + FOREARM_TO_HAND_PX);
    expect(hand.x).toBeGreaterThan(BACK_SHOULDER.x + UPPER_ARM_PX);
    expect(Number.isFinite(pose.siku)).toBe(true);
  });
});

describe('heldRopeArms', () => {
  it('keeps both hands on the rope throughout the lean and the tugs', () => {
    for (const lean of [LEAN_DEG, LEAN_DEG + TUG_DEG / 2, LEAN_DEG + TUG_DEG]) {
      const { kiri, kanan } = heldRopeArms(lean);
      const upper = handPosition(BACK_SHOULDER, kiri, false);
      const lower = handPosition(FRONT_SHOULDER, kanan, true);
      const wantUpper = toLeaningBody(UPPER_GRIP, lean);
      const wantLower = toLeaningBody(LOWER_GRIP, lean);
      expect(Math.hypot(upper.x - wantUpper.x, upper.y - wantUpper.y)).toBeLessThan(1);
      expect(Math.hypot(lower.x - wantLower.x, lower.y - wantLower.y)).toBeLessThan(1);
    }
  });

  it('bends the front elbow out, away from the body', () => {
    expect(heldRopeArms(LEAN_DEG).kanan.bahu).toBeGreaterThan(0);
  });
});

describe('ropeGripArms', () => {
  it('starts with the arms hanging and ends holding the rope', () => {
    const start = ropeGripArms(0, 0);
    expect(Math.abs(start.kiri.bahu)).toBeLessThan(10);
    expect(Math.abs(start.kanan.bahu)).toBeLessThan(10);
    const end = ropeGripArms(100, 30);
    const held = heldRopeArms(ropeLean(100, 30));
    expect(end.kiri.bahu).toBeCloseTo(held.kiri.bahu);
    expect(end.kiri.siku).toBeCloseTo(held.kiri.siku);
    expect(end.kanan.bahu).toBeCloseTo(held.kanan.bahu);
    expect(end.kanan.siku).toBeCloseTo(held.kanan.siku);
  });
});

describe('ropeLook', () => {
  it('looks ahead at first, then at the rope with the head tilted into the lean', () => {
    expect(ropeLook(0)).toEqual({ headTiltDeg: 0, gazeX: 0 });
    const held = ropeLook(LEAN_IN_END_FRAME);
    expect(held.gazeX).toBe(1);
    expect(held.headTiltDeg).toBeGreaterThan(0);
  });
});
