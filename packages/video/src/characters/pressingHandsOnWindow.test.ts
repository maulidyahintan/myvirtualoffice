import { describe, expect, it } from 'vitest';
import {
  BREATH_PX,
  FOG_GROW_FRAMES,
  FOG_MAX_OPACITY,
  GAZE_DOWN,
  GAZE_SIDE,
  HEAD_DROOP_PX,
  HEAD_TILT_DEG,
  PRESSED_ARM,
  PRESS_END_FRAME,
  RAINDROP_COUNT,
  RAINDROP_FALL_FRAMES,
  REST_ARM,
  SHOULDER_DROP_PX,
  SIGH_END_FRAME,
  fingerAngleDeg,
  fogOpacity,
  palmPoint,
  pressShare,
  raindrop,
  sighShare,
  windowArms,
  windowLook,
  windowShoulderDropPx,
} from './pressingHandsOnWindow';

const PANE = { left: 0, right: 200, top: 0, bottom: 300 };
const LONG_AFTER = SIGH_END_FRAME + 500;
/** Largest change allowed from one frame to the next, so nothing jerks (degrees / rig px). */
const MAX_STEP_DEG = 8;
const MAX_STEP_PX = 1.5;

describe('windowArms', () => {
  it('starts with both hands hanging relaxed and ends with both palms on the glass', () => {
    expect(windowArms(0)).toEqual({ kiri: REST_ARM, kanan: REST_ARM });
    expect(windowArms(PRESS_END_FRAME)).toEqual({ kiri: PRESSED_ARM, kanan: PRESSED_ARM });
    expect(windowArms(LONG_AFTER)).toEqual({ kiri: PRESSED_ARM, kanan: PRESSED_ARM });
  });

  it('raises the hands slowly, without a jerk between frames', () => {
    for (let e = 1; e <= PRESS_END_FRAME; e++) {
      const step = Math.abs(windowArms(e).kiri.siku - windowArms(e - 1).kiri.siku);
      expect(step).toBeLessThan(MAX_STEP_DEG);
    }
  });
});

describe('palmPoint', () => {
  it('places the pressed palms mirrored either side of the body, about shoulder height', () => {
    const left = palmPoint(PRESSED_ARM, 'left', 0);
    const right = palmPoint(PRESSED_ARM, 'right', 0);
    expect(left.x + right.x).toBeCloseTo(240);
    expect(left.y).toBeCloseTo(right.y);
    expect(left.x).toBeLessThan(76);
    expect(left.y).toBeGreaterThan(190);
    expect(left.y).toBeLessThan(240);
  });

  it('puts a hanging palm straight below the shoulder, and moves it down with the shoulders', () => {
    const hanging = palmPoint({ bahu: 0, siku: 0 }, 'left', 0);
    expect(hanging.x).toBeCloseTo(76);
    expect(hanging.y).toBeCloseTo(216 + 50 + 51);
    expect(palmPoint(PRESSED_ARM, 'right', SHOULDER_DROP_PX).y - palmPoint(PRESSED_ARM, 'right', 0).y).toBeCloseTo(SHOULDER_DROP_PX);
  });

  it('points the fingers of the two hands in mirrored directions', () => {
    expect(fingerAngleDeg(PRESSED_ARM, 'left')).toBe(-fingerAngleDeg(PRESSED_ARM, 'right'));
  });
});

describe('the sigh', () => {
  it('only begins once the palms rest on the glass', () => {
    expect(pressShare(PRESS_END_FRAME)).toBe(1);
    expect(sighShare(PRESS_END_FRAME)).toBe(0);
    expect(sighShare(SIGH_END_FRAME)).toBe(1);
  });

  it('lets the shoulders sink and stay down, breathing only softly', () => {
    expect(windowShoulderDropPx(0, 0)).toBe(0);
    for (let f = 0; f < 200; f++) {
      const drop = windowShoulderDropPx(LONG_AFTER, f);
      expect(drop).toBeGreaterThanOrEqual(SHOULDER_DROP_PX);
      expect(drop).toBeLessThanOrEqual(SHOULDER_DROP_PX + BREATH_PX);
    }
  });

  it('never moves the shoulders more than a little from one frame to the next', () => {
    for (let e = 1; e < LONG_AFTER; e++) {
      expect(Math.abs(windowShoulderDropPx(e, e) - windowShoulderDropPx(e - 1, e - 1))).toBeLessThan(MAX_STEP_PX);
    }
  });
});

describe('windowLook', () => {
  it('starts looking straight ahead and ends looking out with the head drooping', () => {
    const start = windowLook(0);
    expect(start.headTiltDeg).toBeCloseTo(0);
    expect(start.headDropPx).toBeCloseTo(0);
    expect(start.gazeX).toBeCloseTo(0);
    expect(start.gazeY).toBeCloseTo(0);
    expect(windowLook(LONG_AFTER)).toEqual({ headTiltDeg: HEAD_TILT_DEG, headDropPx: HEAD_DROOP_PX, gazeX: GAZE_SIDE, gazeY: GAZE_DOWN });
  });
});

describe('fogOpacity', () => {
  it('stays clear until the palms touch the glass, then mists up slowly to a soft haze', () => {
    expect(fogOpacity(PRESS_END_FRAME)).toBe(0);
    const half = fogOpacity(PRESS_END_FRAME + FOG_GROW_FRAMES / 2);
    expect(half).toBeGreaterThan(0);
    expect(half).toBeLessThan(FOG_MAX_OPACITY);
    expect(fogOpacity(LONG_AFTER)).toBeCloseTo(FOG_MAX_OPACITY);
  });
});

describe('raindrop', () => {
  it('keeps every drop on the pane', () => {
    for (let i = 0; i < RAINDROP_COUNT; i++) {
      for (let f = 0; f < RAINDROP_FALL_FRAMES; f += 7) {
        const drop = raindrop(i, f, PANE);
        expect(drop.x).toBeGreaterThanOrEqual(PANE.left);
        expect(drop.x).toBeLessThanOrEqual(PANE.right);
        expect(drop.y).toBeGreaterThanOrEqual(PANE.top);
        expect(drop.y).toBeLessThanOrEqual(PANE.bottom);
      }
    }
  });

  it('trickles down slowly and comes back after one fall', () => {
    const now = raindrop(3, 10, PANE);
    const next = raindrop(3, 11, PANE);
    expect(next.y - now.y).toBeCloseTo((PANE.bottom - PANE.top) / RAINDROP_FALL_FRAMES);
    expect(raindrop(3, 10 + RAINDROP_FALL_FRAMES, PANE).y).toBeCloseTo(now.y);
  });

  it('fades in at the top and out at the bottom instead of popping', () => {
    for (let f = 0; f < RAINDROP_FALL_FRAMES; f++) {
      const drop = raindrop(0, f, PANE);
      if (drop.y < PANE.top + 3) expect(drop.opacity).toBeLessThan(0.1);
      if (drop.y > PANE.bottom - 3) expect(drop.opacity).toBeLessThan(0.1);
    }
  });
});
