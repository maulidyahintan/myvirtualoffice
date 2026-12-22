import { describe, expect, it } from 'vitest';
import {
  FENCE_POINT_ARM,
  JAB_DEG,
  RISE_END_FRAME,
  SHOULDER_LIFT_PX,
  STRETCH_PX,
  TIPTOE_LIFT_PX,
  WORRIED_BACK_ARM,
  fenceLook,
  fencePointingArms,
  fenceTiptoeLift,
  jabDeg,
  riseShare,
} from './pointingOverFence';

describe('riseShare', () => {
  it('rises smoothly from 0 to 1 and then holds', () => {
    expect(riseShare(-5)).toBe(0);
    expect(riseShare(0)).toBe(0);
    expect(riseShare(RISE_END_FRAME / 2)).toBeCloseTo(0.5);
    expect(riseShare(RISE_END_FRAME)).toBe(1);
    expect(riseShare(1000)).toBe(1);
  });
});

describe('jabDeg', () => {
  it('does not jab while the arm is still rising', () => {
    for (let e = 0; e <= RISE_END_FRAME; e++) expect(jabDeg(e)).toBe(0);
  });

  it('jabs only softly and pauses between bursts of jabs', () => {
    const jabs = Array.from({ length: 400 }, (_, i) => jabDeg(RISE_END_FRAME + i));
    for (const j of jabs) {
      expect(j).toBeGreaterThanOrEqual(0);
      expect(j).toBeLessThanOrEqual(JAB_DEG);
    }
    expect(Math.max(...jabs)).toBeGreaterThan(JAB_DEG * 0.9);
    expect(jabs.filter((j) => j === 0).length).toBeGreaterThan(50);
  });

  it('changes gently from frame to frame, never snapping', () => {
    for (let e = 0; e < 400; e++) expect(Math.abs(jabDeg(e + 1) - jabDeg(e))).toBeLessThan(1);
  });
});

describe('fencePointingArms', () => {
  it('starts with the arms hanging and ends pointing up over the fence', () => {
    expect(fencePointingArms(0).kanan.bahu).toBeLessThan(20);
    const raised = fencePointingArms(RISE_END_FRAME).kanan;
    expect(raised.bahu).toBeCloseTo(FENCE_POINT_ARM.bahu);
    expect(raised.bahu + raised.siku).toBeGreaterThan(120);
  });

  it('rests the back hand worried against the tummy, never raising it', () => {
    expect(fencePointingArms(RISE_END_FRAME).kiri).toEqual(WORRIED_BACK_ARM);
    for (let e = 0; e < 200; e += 5) expect(fencePointingArms(e).kiri.bahu).toBeLessThan(30);
  });
});

describe('fenceTiptoeLift', () => {
  it('stays on the floor at first and only lifts a little on tiptoe', () => {
    expect(fenceTiptoeLift(0)).toBe(0);
    for (let e = RISE_END_FRAME; e < 400; e++) {
      expect(fenceTiptoeLift(e)).toBeGreaterThanOrEqual(TIPTOE_LIFT_PX);
      expect(fenceTiptoeLift(e)).toBeLessThanOrEqual(TIPTOE_LIFT_PX + STRETCH_PX);
    }
  });

  it('moves smoothly without jumps', () => {
    for (let e = 0; e < 400; e++) expect(Math.abs(fenceTiptoeLift(e + 1) - fenceTiptoeLift(e))).toBeLessThan(1);
  });
});

describe('fenceLook', () => {
  it('looks straight ahead at first, then towards the fence and a little up', () => {
    expect(fenceLook(0)).toEqual({ gazeX: 0, gazeY: 0, headTiltDeg: 0, headLiftPx: 0, shoulderLiftPx: 0, tiptoeLiftPx: 0 });
    const peering = fenceLook(RISE_END_FRAME);
    expect(peering.gazeX).toBe(1);
    expect(peering.gazeY).toBeLessThan(0);
    expect(peering.headTiltDeg).toBeGreaterThan(0);
    expect(peering.shoulderLiftPx).toBe(SHOULDER_LIFT_PX);
    expect(peering.tiptoeLiftPx).toBeGreaterThanOrEqual(TIPTOE_LIFT_PX);
  });
});
