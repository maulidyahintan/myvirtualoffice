import { describe, expect, it } from 'vitest';
import {
  BOX_OPENING,
  CATCH_ARM,
  CATCH_FRAME,
  EXHALE_END_FRAME,
  EXHALE_START_FRAME,
  INHALE_LIFT_PX,
  INHALE_START_FRAME,
  POP_FRAME,
  RELIEVED_DROP_PX,
  boxRattleDeg,
  cakeFlight,
  catchArms,
  catchLook,
  exhaleSwell,
  palmPoint,
  sighShoulderPx,
} from './catchingCake';

const CAUGHT = Number.POSITIVE_INFINITY;

describe('palmPoint', () => {
  it('puts the palm straight below the shoulder when the arm hangs down', () => {
    const palm = palmPoint({ x: 76, y: 216 }, { bahu: 0, siku: 0 }, false);
    expect(palm.x).toBeCloseTo(76);
    expect(palm.y).toBeCloseTo(216 + 50 + 51);
  });

  it('brings both palms together in front of the tummy in the catching pose', () => {
    const back = palmPoint({ x: 76, y: 216 }, CATCH_ARM, false);
    const front = palmPoint({ x: 164, y: 216 }, CATCH_ARM, true);
    expect(Math.abs(back.x - front.x)).toBeLessThan(6);
    expect(back.x).toBeCloseTo(120, -1);
  });
});

describe('cakeFlight', () => {
  it('keeps the cake in the box until it pops out', () => {
    for (let e = 0; e < POP_FRAME; e++) expect(cakeFlight(e)).toEqual({ ...BOX_OPENING, spinDeg: 0, inBox: true });
  });

  it('flies up in an arc above the box before coming down to the hands', () => {
    const mid = cakeFlight((POP_FRAME + CATCH_FRAME) / 2);
    expect(mid.inBox).toBe(false);
    expect(mid.y).toBeLessThan(BOX_OPENING.y - 60);
    expect(mid.x).toBeLessThan(BOX_OPENING.x);
  });

  it('moves smoothly from the box to the hands without jumping', () => {
    for (let e = POP_FRAME; e < CATCH_FRAME + 20; e++) {
      const a = cakeFlight(e);
      const b = cakeFlight(e + 1);
      expect(Math.hypot(b.x - a.x, b.y - a.y)).toBeLessThan(14);
    }
  });

  it('lands upright in front of the child and stays on the palms', () => {
    const caught = cakeFlight(CATCH_FRAME);
    expect(caught.spinDeg).toBe(0);
    expect(caught.x).toBeCloseTo(120, -1);
    expect(cakeFlight(CAUGHT).spinDeg).toBe(0);
    expect(Number.isFinite(cakeFlight(CAUGHT).y)).toBe(true);
  });
});

describe('catchArms', () => {
  it('starts with both arms hanging relaxed', () => {
    const { kiri, kanan } = catchArms(0);
    expect(kiri.bahu).toBeLessThan(10);
    expect(kanan).toEqual(kiri);
  });

  it('holds both hands out before the cake arrives and closes them round it at the catch', () => {
    expect(catchArms(CATCH_FRAME - 18).kiri.bahu).toBeGreaterThan(30);
    expect(catchArms(CATCH_FRAME).kiri).toEqual(CATCH_ARM);
  });

  it('keeps holding the cake once the dip is over', () => {
    expect(catchArms(CAUGHT).kiri).toEqual(CATCH_ARM);
  });

  it('moves the arms quickly but never with a jerk', () => {
    for (let e = 0; e < 120; e++) {
      const a = catchArms(e).kiri;
      const b = catchArms(e + 1).kiri;
      expect(Math.abs(b.bahu - a.bahu)).toBeLessThan(9);
      expect(Math.abs(b.siku - a.siku)).toBeLessThan(25);
    }
  });
});

describe('sigh of relief', () => {
  it('lifts the shoulders with the breath in and lowers them with the breath out', () => {
    expect(sighShoulderPx(INHALE_START_FRAME)).toBeCloseTo(0);
    expect(sighShoulderPx(EXHALE_START_FRAME)).toBeCloseTo(-INHALE_LIFT_PX);
    expect(sighShoulderPx(EXHALE_END_FRAME)).toBeCloseTo(RELIEVED_DROP_PX);
    expect(sighShoulderPx(CAUGHT)).toBeCloseTo(RELIEVED_DROP_PX);
  });

  it('closes the eyes gently during the breath out and opens them again afterwards', () => {
    expect(catchLook(EXHALE_START_FRAME).eyelid).toBe(0);
    expect(catchLook((EXHALE_START_FRAME + EXHALE_END_FRAME) / 2).eyelid).toBeGreaterThan(0.8);
    expect(catchLook(EXHALE_END_FRAME).eyelid).toBeCloseTo(0);
  });

  it('only breathes out after the cake is caught', () => {
    for (let e = 0; e <= CATCH_FRAME; e++) expect(exhaleSwell(e)).toBe(0);
  });
});

describe('catchLook', () => {
  it('looks at the box, follows the cake across, then looks down at it in the hands', () => {
    expect(catchLook(0).gazeX).toBe(1);
    expect(catchLook(CATCH_FRAME).gazeX).toBe(0);
    expect(catchLook(CATCH_FRAME).gazeY).toBeGreaterThan(0.5);
    for (let e = 0; e < 120; e++) {
      const look = catchLook(e);
      expect(Math.abs(look.gazeX)).toBeLessThanOrEqual(1);
      expect(Math.abs(look.gazeY)).toBeLessThanOrEqual(1);
    }
  });
});

describe('boxRattleDeg', () => {
  it('rattles softly only just before the cake pops out', () => {
    expect(boxRattleDeg(0)).toBe(0);
    expect(boxRattleDeg(POP_FRAME)).toBe(0);
    for (let e = 0; e < 60; e++) expect(Math.abs(boxRattleDeg(e))).toBeLessThanOrEqual(4);
    const rattles = Array.from({ length: POP_FRAME }, (_, e) => Math.abs(boxRattleDeg(e)));
    expect(Math.max(...rattles)).toBeGreaterThan(1);
  });
});
