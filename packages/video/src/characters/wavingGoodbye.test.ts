import { describe, expect, it } from 'vitest';
import {
  HEAD_SWAY_DEG,
  RAISE_END_FRAME,
  TIPTOE_BOB_PX,
  TIPTOE_LIFT_PX,
  WAVE_ARM,
  WAVE_SHOULDER_LIFT_PX,
  WAVE_SWING_DEG,
  raiseShare,
  waveLook,
  wavePhase,
  waveTiptoeLift,
  wavingArms,
} from './wavingGoodbye';

describe('raiseShare', () => {
  it('rises smoothly from 0 to 1 and then holds', () => {
    expect(raiseShare(-5)).toBe(0);
    expect(raiseShare(0)).toBe(0);
    expect(raiseShare(RAISE_END_FRAME / 2)).toBeCloseTo(0.5);
    expect(raiseShare(RAISE_END_FRAME)).toBe(1);
    expect(raiseShare(500)).toBe(1);
  });
});

describe('wavePhase', () => {
  it('does not wave while the hand is still rising', () => {
    for (let e = 0; e <= RAISE_END_FRAME; e++) expect(wavePhase(e)).toBe(0);
  });

  it('waves to both sides once the hand is up', () => {
    const phases = Array.from({ length: 120 }, (_, i) => wavePhase(RAISE_END_FRAME + i));
    expect(Math.max(...phases)).toBeGreaterThan(0.95);
    expect(Math.min(...phases)).toBeLessThan(-0.95);
  });

  it('waves slowly, changing only a little from frame to frame', () => {
    for (let e = 0; e < 200; e++) expect(Math.abs(wavePhase(e + 1) - wavePhase(e))).toBeLessThan(0.2);
  });
});

describe('wavingArms', () => {
  it('starts with the arms hanging and raises the front hand high', () => {
    expect(wavingArms(0).kanan.bahu).toBeLessThan(20);
    expect(wavingArms(RAISE_END_FRAME).kanan).toEqual(WAVE_ARM);
  });

  it('swings only the forearm, within the wave range, while the upper arm stays up', () => {
    for (let e = RAISE_END_FRAME; e < 200; e += 3) {
      const arm = wavingArms(e).kanan;
      expect(arm.bahu).toBe(WAVE_ARM.bahu);
      expect(Math.abs(arm.siku - WAVE_ARM.siku)).toBeLessThanOrEqual(WAVE_SWING_DEG);
    }
  });

  it('keeps the back arm low and relaxed', () => {
    for (let e = 0; e < 100; e += 5) expect(wavingArms(e).kiri.bahu).toBeLessThan(20);
  });
});

describe('waveTiptoeLift', () => {
  it('stays on the floor at the start and lifts only a little on tiptoe', () => {
    expect(waveTiptoeLift(0)).toBe(0);
    for (let e = RAISE_END_FRAME; e < 200; e++) {
      expect(waveTiptoeLift(e)).toBeGreaterThanOrEqual(TIPTOE_LIFT_PX);
      expect(waveTiptoeLift(e)).toBeLessThanOrEqual(TIPTOE_LIFT_PX + TIPTOE_BOB_PX);
    }
  });
});

describe('waveLook', () => {
  it('lifts the front shoulder with the arm and sways the head only gently', () => {
    expect(waveLook(0)).toEqual({ headTiltDeg: 0, shoulderLiftPx: 0 });
    expect(waveLook(RAISE_END_FRAME).shoulderLiftPx).toBe(WAVE_SHOULDER_LIFT_PX);
    for (let e = 0; e < 200; e += 4) expect(Math.abs(waveLook(e).headTiltDeg)).toBeLessThanOrEqual(HEAD_SWAY_DEG);
  });
});
