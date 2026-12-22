import { describe, expect, it } from 'vitest';
import {
  CHIN_LIFT_PX,
  HEAD_SWAY_DEG,
  HIP_ARM,
  KNEE_TREMBLE_DEG,
  SHOO_ARM_SWING_DEG,
  SHOO_FOREARM_SWING_DEG,
  SHOO_SHOULDER_LIFT_PX,
  THRUST_ARM,
  THRUST_END_FRAME,
  kneeTremble,
  shooLook,
  shooPhase,
  shovelArms,
  thrustShare,
} from './wavingShovel';

describe('thrustShare', () => {
  it('rises smoothly from 0 to 1 and then holds', () => {
    expect(thrustShare(-3)).toBe(0);
    expect(thrustShare(0)).toBe(0);
    expect(thrustShare(THRUST_END_FRAME / 2)).toBeCloseTo(0.5);
    expect(thrustShare(THRUST_END_FRAME)).toBe(1);
    expect(thrustShare(400)).toBe(1);
  });
});

describe('shooPhase', () => {
  it('does not swing while the shovel is still being raised', () => {
    for (let e = 0; e <= THRUST_END_FRAME; e++) expect(shooPhase(e)).toBe(0);
  });

  it('swings to both sides once the shovel is up', () => {
    const phases = Array.from({ length: 90 }, (_, i) => shooPhase(THRUST_END_FRAME + i));
    expect(Math.max(...phases)).toBeGreaterThan(0.95);
    expect(Math.min(...phases)).toBeLessThan(-0.95);
  });

  it('swings smoothly, without jerks between frames', () => {
    for (let e = 0; e < 200; e++) expect(Math.abs(shooPhase(e + 1) - shooPhase(e))).toBeLessThan(0.25);
  });
});

describe('shovelArms', () => {
  it('starts with the arms hanging and ends the thrust with the shovel up and the fist on the hip', () => {
    expect(shovelArms(0).kanan.bahu).toBeLessThan(20);
    expect(shovelArms(0).kiri.bahu).toBeLessThan(20);
    expect(shovelArms(THRUST_END_FRAME)).toEqual({ kiri: HIP_ARM, kanan: THRUST_ARM });
  });

  it('keeps the shovel raised above the shoulder line while shooing, within the swing range', () => {
    for (let e = THRUST_END_FRAME; e < 200; e += 2) {
      const arm = shovelArms(e).kanan;
      expect(Math.abs(arm.bahu - THRUST_ARM.bahu)).toBeLessThanOrEqual(SHOO_ARM_SWING_DEG);
      expect(Math.abs(arm.siku - THRUST_ARM.siku)).toBeLessThanOrEqual(SHOO_FOREARM_SWING_DEG);
      expect(arm.bahu + arm.siku).toBeGreaterThan(90);
    }
  });

  it('keeps the back fist still on the hip while the shovel swings', () => {
    for (let e = THRUST_END_FRAME; e < 200; e += 5) expect(shovelArms(e).kiri).toEqual(HIP_ARM);
  });
});

describe('kneeTremble', () => {
  it('is still at the start and only quivers a tiny bit afterwards', () => {
    expect(kneeTremble(0)).toBe(0);
    const tremble = Array.from({ length: 120 }, (_, i) => kneeTremble(THRUST_END_FRAME + i));
    for (const deg of tremble) expect(Math.abs(deg)).toBeLessThanOrEqual(KNEE_TREMBLE_DEG);
    expect(Math.max(...tremble)).toBeGreaterThan(KNEE_TREMBLE_DEG * 0.9);
  });
});

describe('shooLook', () => {
  it('lifts the chin and front shoulder with the thrust and looks out towards the waves', () => {
    for (const value of Object.values(shooLook(0))) expect(value).toBeCloseTo(0);
    const up = shooLook(THRUST_END_FRAME);
    expect(up.headLiftPx).toBe(CHIN_LIFT_PX);
    expect(up.shoulderLiftPx).toBe(SHOO_SHOULDER_LIFT_PX);
    expect(up.gazeX).toBeGreaterThan(0);
    expect(up.gazeY).toBeLessThan(0);
  });

  it('sways the head only gently', () => {
    for (let e = 0; e < 200; e += 3) expect(Math.abs(shooLook(e).headTiltDeg)).toBeLessThanOrEqual(HEAD_SWAY_DEG);
  });
});
