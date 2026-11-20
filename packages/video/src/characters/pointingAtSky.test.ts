import { describe, expect, it } from 'vitest';
import { POINT_ARM, POINT_SHOULDER_LIFT_PX, RAISE_END_FRAME, TIPTOE_BOB_PX, TIPTOE_LIFT_PX, pointingArms, raiseShare, skyLook, tiptoeLift } from './pointingAtSky';

describe('raiseShare', () => {
  it('rises smoothly from 0 to 1 and then holds', () => {
    expect(raiseShare(-5)).toBe(0);
    expect(raiseShare(0)).toBe(0);
    expect(raiseShare(RAISE_END_FRAME / 2)).toBeCloseTo(0.5);
    expect(raiseShare(RAISE_END_FRAME)).toBe(1);
    expect(raiseShare(500)).toBe(1);
  });
});

describe('pointingArms', () => {
  it('starts with the arms hanging and ends with the front arm raised high', () => {
    expect(pointingArms(0, 0).kanan.bahu).toBeLessThan(20);
    const raised = pointingArms(RAISE_END_FRAME, 0).kanan;
    expect(raised.bahu).toBeCloseTo(POINT_ARM.bahu);
    expect(raised.bahu + raised.siku).toBeGreaterThan(120);
  });

  it('only sways the pointing arm a little while holding the pose', () => {
    for (let f = 0; f < 200; f += 7) expect(Math.abs(pointingArms(100, f).kanan.bahu - POINT_ARM.bahu)).toBeLessThanOrEqual(2);
  });

  it('keeps the back arm low, never raising it', () => {
    for (let e = 0; e < 60; e += 5) expect(pointingArms(e, e).kiri.bahu).toBeLessThan(30);
  });
});

describe('tiptoeLift', () => {
  it('stays on the floor before the action and lifts only a little on tiptoe', () => {
    expect(tiptoeLift(0, 30)).toBe(0);
    for (let f = 0; f < 200; f++) {
      expect(tiptoeLift(100, f)).toBeGreaterThanOrEqual(TIPTOE_LIFT_PX);
      expect(tiptoeLift(100, f)).toBeLessThanOrEqual(TIPTOE_LIFT_PX + TIPTOE_BOB_PX);
    }
  });
});

describe('skyLook', () => {
  it('looks straight ahead at first, then up towards the pointing hand', () => {
    expect(skyLook(0)).toEqual({ gazeX: 0, gazeY: 0, headTiltDeg: 0, headLiftPx: 0, shoulderLiftPx: 0 });
    const up = skyLook(RAISE_END_FRAME);
    expect(up.gazeY).toBe(-1);
    expect(up.gazeX).toBeGreaterThan(0);
    expect(up.headTiltDeg).toBeGreaterThan(0);
    expect(up.shoulderLiftPx).toBe(POINT_SHOULDER_LIFT_PX);
  });
});
