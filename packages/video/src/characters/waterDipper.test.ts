import { describe, expect, it } from 'vitest';
import { handPosition } from './swingRopeGrip';
import {
  AIM_BACK_GRIP,
  AIM_FRONT_GRIP,
  ANT_ROW,
  CUP_TIP_DEG,
  LIFT_END_FRAME,
  LIFT_START_FRAME,
  LOW_BACK_GRIP,
  LOW_FRONT_GRIP,
  SHOULDER_RAISE_PX,
  TENSE_FRAMES,
  antOpacity,
  antPosition,
  dipperArms,
  dipperGrips,
  dipperPlacement,
  liftShare,
  shoulderRaisePx,
} from './waterDipper';

const BACK_SHOULDER = { x: 76, y: 216 };
const FRONT_SHOULDER = { x: 164, y: 216 };

describe('shoulderRaisePx', () => {
  it('tenses the shoulders up gradually, then holds them raised', () => {
    expect(shoulderRaisePx(0)).toBe(0);
    expect(shoulderRaisePx(TENSE_FRAMES / 2)).toBeGreaterThan(0);
    expect(shoulderRaisePx(TENSE_FRAMES / 2)).toBeLessThan(SHOULDER_RAISE_PX);
    expect(shoulderRaisePx(TENSE_FRAMES)).toBeCloseTo(SHOULDER_RAISE_PX);
    expect(shoulderRaisePx(200)).toBeCloseTo(SHOULDER_RAISE_PX);
  });
});

describe('liftShare', () => {
  it('waits while the shoulders tense, lifts smoothly, then stays lifted', () => {
    expect(liftShare(LIFT_START_FRAME)).toBe(0);
    expect(liftShare((LIFT_START_FRAME + LIFT_END_FRAME) / 2)).toBeCloseTo(0.5);
    expect(liftShare(LIFT_END_FRAME)).toBe(1);
    expect(liftShare(500)).toBe(1);
  });

  it('never jumps by much from one frame to the next', () => {
    for (let f = 0; f < 100; f++) expect(Math.abs(liftShare(f + 1) - liftShare(f))).toBeLessThan(0.05);
  });
});

describe('dipperGrips', () => {
  it('holds the dipper low at first and at chest height once lifted', () => {
    expect(dipperGrips(0, 0).back).toEqual(LOW_BACK_GRIP);
    expect(dipperGrips(0, 0).front).toEqual(LOW_FRONT_GRIP);
    const aimed = dipperGrips(LIFT_END_FRAME, 0);
    expect(aimed.back.y).toBeCloseTo(AIM_BACK_GRIP.y);
    expect(aimed.front.x).toBeCloseTo(AIM_FRONT_GRIP.x);
  });

  it('hovers only softly once aimed', () => {
    for (let f = 0; f < 120; f++) expect(Math.abs(dipperGrips(LIFT_END_FRAME, f).front.y - AIM_FRONT_GRIP.y)).toBeLessThanOrEqual(1.5);
  });
});

describe('dipperArms', () => {
  it('puts both hands on the handle, low and aimed', () => {
    for (const elapsed of [TENSE_FRAMES, LIFT_END_FRAME]) {
      const arms = dipperArms(elapsed, 0);
      const grips = dipperGrips(elapsed, 0);
      const raise = shoulderRaisePx(elapsed);
      const back = handPosition({ x: BACK_SHOULDER.x, y: BACK_SHOULDER.y - raise }, arms.kiri, false);
      const front = handPosition({ x: FRONT_SHOULDER.x, y: FRONT_SHOULDER.y - raise }, arms.kanan, true);
      expect(back.x).toBeCloseTo(grips.back.x, 0);
      expect(back.y).toBeCloseTo(grips.back.y, 0);
      expect(front.x).toBeCloseTo(grips.front.x, 0);
      expect(front.y).toBeCloseTo(grips.front.y, 0);
    }
  });
});

describe('dipperPlacement', () => {
  it('puts the cup past the front hand and tips it down towards the ants once aimed', () => {
    const aimed = dipperPlacement(LIFT_END_FRAME, 0);
    expect(aimed.cup.x).toBeGreaterThan(AIM_FRONT_GRIP.x);
    expect(aimed.handleDeg).toBeGreaterThan(0);
    expect(aimed.cupDeg - aimed.handleDeg).toBeCloseTo(CUP_TIP_DEG);
  });

  it('keeps the cup upright while it is still held low', () => {
    const low = dipperPlacement(0, 0);
    expect(low.handleDeg).toBeCloseTo(0);
    expect(low.cupDeg).toBeCloseTo(0);
  });
});

describe('antPosition', () => {
  it('keeps every ant on the ground inside the row', () => {
    for (let f = 0; f < 600; f += 7) {
      for (let i = 0; i < ANT_ROW.count; i++) {
        const ant = antPosition(i, f);
        expect(ant.y).toBe(ANT_ROW.groundY);
        expect(ant.x).toBeGreaterThanOrEqual(ANT_ROW.startX);
        expect(ant.x).toBeLessThan(ANT_ROW.endX);
      }
    }
  });

  it('walks slowly to the right', () => {
    expect(antPosition(0, 10).x).toBeGreaterThan(antPosition(0, 0).x);
    expect(antPosition(0, 1).x - antPosition(0, 0).x).toBeLessThan(1);
  });
});

describe('antOpacity', () => {
  it('fades the ants softly at both ends of the row', () => {
    expect(antOpacity(ANT_ROW.startX)).toBe(0);
    expect(antOpacity(ANT_ROW.endX)).toBe(0);
    expect(antOpacity((ANT_ROW.startX + ANT_ROW.endX) / 2)).toBe(1);
  });
});
