import { describe, expect, it } from 'vitest';
import {
  ARM_RAISE_END_FRAME,
  CAT_HEAD,
  HEAD_LIFT_PX,
  HEAD_TILT_DEG,
  LEAN_BACK_DEG,
  STARTLE_FRAMES,
  STEP_BACK_PX,
  armRaise,
  bodyShift,
  pointingAtCatArms,
  surprisedLook,
  toBody,
} from './pointingAtCat';
import { pointingFinger } from './pointingAtBee';

const SETTLED = Number.POSITIVE_INFINITY;

describe('bodyShift', () => {
  it('starts standing upright in place', () => {
    for (const value of Object.values(bodyShift(0, 0))) expect(value).toBeCloseTo(0);
  });

  it('ends stepped back and leaning back a little, away from the cat', () => {
    const shift = bodyShift(SETTLED, 0);
    expect(shift.x).toBeCloseTo(-STEP_BACK_PX);
    expect(shift.y).toBeCloseTo(0);
    expect(shift.leanDeg).toBeCloseTo(-LEAN_BACK_DEG);
  });

  it('hops up softly during the startle and lands again', () => {
    expect(bodyShift(STARTLE_FRAMES / 2, 0).y).toBeLessThan(-4);
    expect(bodyShift(STARTLE_FRAMES, 0).y).toBeCloseTo(0);
  });

  it('moves smoothly, without a jerk between frames', () => {
    for (let e = 1; e < 60; e++) {
      const a = bodyShift(e - 1, e - 1);
      const b = bodyShift(e, e);
      expect(Math.abs(b.x - a.x)).toBeLessThan(1.5);
      expect(Math.abs(b.y - a.y)).toBeLessThan(1.5);
      expect(Math.abs(b.leanDeg - a.leanDeg)).toBeLessThan(0.6);
    }
  });
});

describe('toBody', () => {
  it('leaves points unchanged while standing still', () => {
    const p = toBody(CAT_HEAD, { x: 0, y: 0, leanDeg: 0 });
    expect(p.x).toBeCloseTo(CAT_HEAD.x);
    expect(p.y).toBeCloseTo(CAT_HEAD.y);
  });

  it('moves the cat further away in body coordinates once the child has stepped back', () => {
    expect(toBody(CAT_HEAD, bodyShift(SETTLED, 0)).x).toBeGreaterThan(CAT_HEAD.x);
  });
});

describe('pointingAtCatArms', () => {
  it('starts with both arms hanging down', () => {
    const { kiri, kanan } = pointingAtCatArms(0, 0);
    expect(kiri.bahu).toBeLessThan(10);
    expect(kanan.bahu).toBeLessThan(10);
  });

  it('then points down and out towards the cat with a nearly straight arm', () => {
    const { kanan } = pointingAtCatArms(SETTLED, 0);
    expect(kanan.bahu).toBeGreaterThan(30);
    expect(kanan.bahu).toBeLessThan(80);
    expect(Math.abs(kanan.siku)).toBeLessThan(25);
  });

  it('lifts the back hand out to the side in surprise', () => {
    expect(pointingAtCatArms(SETTLED, 0).kiri.bahu).toBeGreaterThan(20);
    expect(armRaise(ARM_RAISE_END_FRAME)).toBe(1);
  });

  it('bobs the pointing hand gently, a little each frame', () => {
    for (let f = 1; f < 200; f++) {
      const a = pointingAtCatArms(f - 1, f - 1).kanan;
      const b = pointingAtCatArms(f, f).kanan;
      expect(Math.abs(b.bahu - a.bahu)).toBeLessThan(5);
    }
  });

  it('aims the finger at the cat and keeps it short of reaching it', () => {
    const shift = bodyShift(SETTLED, 0);
    const cat = toBody(CAT_HEAD, shift);
    const { from, to } = pointingFinger(pointingAtCatArms(SETTLED, 0).kanan);
    expect(Math.hypot(cat.x - to.x, cat.y - to.y)).toBeLessThan(Math.hypot(cat.x - from.x, cat.y - from.y));
    expect(Math.hypot(cat.x - to.x, cat.y - to.y)).toBeGreaterThan(20);
  });
});

describe('surprisedLook', () => {
  it('turns the eyes to the cat and tilts the head back once startled', () => {
    const start = surprisedLook(0);
    for (const value of Object.values(start)) expect(value).toBeCloseTo(0);
    const look = surprisedLook(SETTLED);
    expect(look.headTiltDeg).toBe(HEAD_TILT_DEG);
    expect(look.headLiftPx).toBe(HEAD_LIFT_PX);
    expect(look.gazeX).toBe(1);
    expect(look.gazeY).toBeGreaterThan(0);
  });
});
